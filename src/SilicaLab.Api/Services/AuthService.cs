using ErrorOr;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos.Auth;

namespace SilicaLab.Api.Services;

public interface IAuthService
{
    Task<ErrorOr<AuthSessionResult>> RegisterAsync(RegisterRequest request);
    Task<ErrorOr<AuthSessionResult>> LoginAsync(LoginRequest request);
    Task<ErrorOr<AuthSessionResult>> RefreshAsync(string rawRefreshToken);
    Task<ErrorOr<Success>> LogoutAsync(string? rawRefreshToken);
    Task<ErrorOr<Success>> LogoutAllAsync(Guid userId);
    Task<ErrorOr<UserDto>> GetCurrentUserAsync(Guid userId);
}

public class AuthService(
    AppDbContext dbContext,
    IPasswordHasher<AppUser> passwordHasher,
    ITokenService tokenService) : IAuthService
{
    private const string RotatedReason = "Rotated";
    private const int MaxFailedAttempts = 5;
    private const int MaxActiveSessionsGlobal = 3;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan ReuseDetectionGraceWindow = TimeSpan.FromSeconds(10);

    private static readonly string DummyPasswordHash = new PasswordHasher<AppUser>().HashPassword(new AppUser(), "DummyPassword#123!");

    public async Task<ErrorOr<AuthSessionResult>> RegisterAsync(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var emailExists = await dbContext.Users.AnyAsync(u => u.Email == email);

        if (emailExists)
            return Error.Conflict("Auth.EmailInUse", "An account with this email already exists.");

        if (!Enum.TryParse<UserRole>(request.Role, ignoreCase: true, out var role) || role == UserRole.Admin)
            return Error.Validation("Auth.InvalidRole", "Role must be either Student or Teacher.");

        var user = new AppUser
        {
            Id = Guid.CreateVersion7(),
            Email = email,
            FullName = request.FullName.Trim(),
            Role = role,
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        dbContext.Users.Add(user);

        var session = IssueSessionTokens(user);
        await dbContext.SaveChangesAsync();
        return session;
    }

    public async Task<ErrorOr<AuthSessionResult>> LoginAsync(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null)
        {
            passwordHasher.VerifyHashedPassword(new AppUser(), DummyPasswordHash, request.Password);
            return Error.Unauthorized("Auth.InvalidCredentials", "Invalid email or password.");
        }

        var now = DateTimeOffset.UtcNow;

        if (user.LockoutEnd.HasValue && user.LockoutEnd > now)
        {
            var remainingMinutes = Math.Ceiling((user.LockoutEnd.Value - now).TotalMinutes);
            return Error.Forbidden("Auth.LockedOut", $"Account is locked. Try again in {remainingMinutes} minute(s).");
        }

        var verifyResult = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);

        if (verifyResult == PasswordVerificationResult.Failed)
        {
            user.FailedLoginAttempts++;
            if (user.FailedLoginAttempts >= MaxFailedAttempts)
            {
                user.LockoutEnd = now.Add(LockoutDuration);
                user.FailedLoginAttempts = 0;
            }

            await dbContext.SaveChangesAsync();
            return Error.Unauthorized("Auth.InvalidCredentials", "Invalid email or password.");
        }

        if (!user.IsActive)
            return Error.Forbidden("Auth.AccountDisabled", "Your account has been disabled.");

        if (verifyResult == PasswordVerificationResult.SuccessRehashNeeded)
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        user.FailedLoginAttempts = 0;
        user.LockoutEnd = null;

        await EnforceSessionLimitAsync(user.Id, now);

        var session = IssueSessionTokens(user);
        await dbContext.SaveChangesAsync();

        return session;
    }

    public async Task<ErrorOr<AuthSessionResult>> RefreshAsync(string rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return Error.Unauthorized("Auth.MissingRefreshToken", "Refresh token is required.");

        var tokenHash = tokenService.HashToken(rawRefreshToken);
        var now = DateTimeOffset.UtcNow;

        var existingToken = await dbContext.RefreshTokens
            .AsNoTracking()
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash);

        if (existingToken is null || existingToken.ExpiresAt <= now)
            return Error.Unauthorized("Auth.InvalidRefreshToken", "Session is invalid or has expired.");

        if (!existingToken.User.IsActive)
            return Error.Forbidden("Auth.AccountDisabled", "Your account has been disabled.");

        if (existingToken.RevokedAt is not null)
            return await HandleRevokedTokenAsync(existingToken, now);

        // NORMAL ROTATION
        var newRefreshToken = tokenService.GenerateRefreshToken(existingToken.FamilyId); // SAME FamilyId
        var newTokenId = Guid.CreateVersion7();

        await using var transaction = await dbContext.Database.BeginTransactionAsync();

        dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = newTokenId,
            UserId = existingToken.UserId,
            TokenHash = newRefreshToken.TokenHash,
            ExpiresAt = newRefreshToken.ExpiresAt,
            CreatedAt = now,
            FamilyId = existingToken.FamilyId
        });
        await dbContext.SaveChangesAsync();

        var claimed = await dbContext.RefreshTokens
            .Where(rt => rt.Id == existingToken.Id && rt.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(rt => rt.RevokedAt, now)
                .SetProperty(rt => rt.RevokedReason, RotatedReason)
                .SetProperty(rt => rt.ReplacedByTokenId, (Guid?)newTokenId));

        if (claimed == 0)
        {
            await transaction.RollbackAsync();
            dbContext.ChangeTracker.Clear();
            return IssueAccessTokenOnly(existingToken.User);
        }

        await transaction.CommitAsync();

        var newAccessToken = tokenService.GenerateAccessToken(existingToken.User);
        var authResponse = new AuthResponse(newAccessToken.Token, newAccessToken.ExpiresInSeconds, MapToUserDto(existingToken.User));
        return new AuthSessionResult(authResponse, newRefreshToken.RawToken, newRefreshToken.ExpiresAt);
    }

    private async Task<ErrorOr<AuthSessionResult>> HandleRevokedTokenAsync(RefreshToken token, DateTimeOffset now)
    {
        if (token.RevokedReason != RotatedReason)
            return Error.Unauthorized("Auth.InvalidRefreshToken", "Session is invalid or has expired.");

        if (now - token.RevokedAt!.Value > ReuseDetectionGraceWindow)
        {
            await RevokeFamilyAsync(token.FamilyId, now, "ReuseDetected");
            return Error.Unauthorized("Auth.TokenReuseDetected", "Security violation: token reuse detected. Please log in again.");
        }
return IssueAccessTokenOnly(token.User);
    }

    private AuthSessionResult IssueAccessTokenOnly(AppUser user)
    {
        var accessToken = tokenService.GenerateAccessToken(user);
        var response = new AuthResponse(accessToken.Token, accessToken.ExpiresInSeconds, MapToUserDto(user));
        return new AuthSessionResult(response);
    }

    public async Task<ErrorOr<Success>> LogoutAsync(string? rawRefreshToken)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return Result.Success;

        var tokenHash = tokenService.HashToken(rawRefreshToken);
        var now = DateTimeOffset.UtcNow;

        await dbContext.RefreshTokens
            .Where(rt => rt.TokenHash == tokenHash && rt.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(rt => rt.RevokedAt, now)
                .SetProperty(rt => rt.RevokedReason, "Logout"));

        return Result.Success;
    }

    public async Task<ErrorOr<Success>> LogoutAllAsync(Guid userId)
    {
        var now = DateTimeOffset.UtcNow;
        await dbContext.RefreshTokens
            .Where(rt => rt.UserId == userId && rt.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(rt => rt.RevokedAt, now)
                .SetProperty(rt => rt.RevokedReason, "AdminRevoked"));

        return Result.Success;
    }

    public async Task<ErrorOr<UserDto>> GetCurrentUserAsync(Guid userId)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);

        if (user is null)
            return Error.NotFound("Auth.UserNotFound", "User not found.");

        return MapToUserDto(user);
    }

    private AuthSessionResult IssueSessionTokens(AppUser user)
    {
        var now = DateTimeOffset.UtcNow;
        var accessToken = tokenService.GenerateAccessToken(user);
        var refreshToken = tokenService.GenerateRefreshToken();

        dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.CreateVersion7(),
            UserId = user.Id,
            TokenHash = refreshToken.TokenHash,
            ExpiresAt = refreshToken.ExpiresAt,
            CreatedAt = now,
            FamilyId = refreshToken.FamilyId,
            ReplacedByTokenId = null
        });

        var response = new AuthResponse(accessToken.Token, accessToken.ExpiresInSeconds, MapToUserDto(user));
        return new AuthSessionResult(response, refreshToken.RawToken, refreshToken.ExpiresAt);
    }

    private Task RevokeFamilyAsync(Guid familyId, DateTimeOffset now, string reason)
    {
        return dbContext.RefreshTokens
            .Where(rt => rt.FamilyId == familyId && rt.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(rt => rt.RevokedAt, now)
                .SetProperty(rt => rt.RevokedReason, reason));
    }

    private async Task EnforceSessionLimitAsync(Guid userId, DateTimeOffset now)
    {
        var activeTokens = await dbContext.RefreshTokens
            .Where(rt => rt.UserId == userId && rt.RevokedAt == null && rt.ExpiresAt > now)
            .OrderBy(rt => rt.CreatedAt)
            .ToListAsync();

        var overflow = activeTokens.Count - MaxActiveSessionsGlobal + 1;
        if (overflow > 0)
        {
            foreach (var oldest in activeTokens.Take(overflow))
            {
                oldest.RevokedAt = now;
                oldest.RevokedReason = "SessionLimitExceeded";
            }
            await dbContext.SaveChangesAsync();
        }
    }

    private static UserDto MapToUserDto(AppUser user) => new(user.Id, user.FullName, user.Email, user.Role.ToString());
}