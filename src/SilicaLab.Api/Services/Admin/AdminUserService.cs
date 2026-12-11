using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminUserService
{
    Task<ErrorOr<IReadOnlyList<AdminUserDto>>> GetUsersAsync();
    Task<ErrorOr<AdminUserDto>> ChangeUserRoleAsync(Guid actorUserId, Guid targetUserId, UpdateUserRoleRequest request);
    Task<ErrorOr<AdminUserDto>> SetUserActiveAsync(Guid actorUserId, Guid targetUserId, UpdateUserActiveRequest request);
}

public class AdminUserService(AppDbContext dbContext) : IAdminUserService
{
    public async Task<ErrorOr<IReadOnlyList<AdminUserDto>>> GetUsersAsync()
    {
        var coursesCount = await dbContext.Courses
            .AsNoTracking()
            .GroupBy(c => c.TeacherId)
            .Select(g => new { TeacherId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TeacherId, x => x.Count);

        var enrollmentsCount = await dbContext.Enrollments
            .AsNoTracking()
            .GroupBy(e => e.StudentId)
            .Select(g => new { StudentId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.StudentId, x => x.Count);

        var certificatesCount = await dbContext.Certificates
            .AsNoTracking()
            .GroupBy(c => c.StudentId)
            .Select(g => new { StudentId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.StudentId, x => x.Count);

        var users = await dbContext.Users
            .AsNoTracking()
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new AdminUserDto(
                u.Id,
                u.FullName,
                u.Email,
                u.Role,
                u.IsActive,
                coursesCount.GetValueOrDefault(u.Id, 0),
                enrollmentsCount.GetValueOrDefault(u.Id, 0),
                certificatesCount.GetValueOrDefault(u.Id, 0),
                u.CreatedAt))
            .ToListAsync();

        return users;
    }

    public async Task<ErrorOr<AdminUserDto>> ChangeUserRoleAsync(
        Guid actorUserId,
        Guid targetUserId,
        UpdateUserRoleRequest request)
    {
        if (actorUserId == targetUserId)
            return Error.Validation("Admin.SelfAction", "You cannot change your own role.");

        if (request.Role == UserRole.Admin)
            return Error.Validation("Admin.InvalidRole", "Promoting users to Admin is not allowed.");

        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == targetUserId);
        if (user is null)
            return Error.NotFound("User.NotFound", "User was not found.");

        if (user.Role == UserRole.Admin)
            return Error.Forbidden("Admin.ProtectedUser", "Admin accounts cannot be modified.");

        if (user.Role == request.Role)
            return await BuildAdminUserDtoAsync(user);

        if (user.Role == UserRole.Teacher && request.Role == UserRole.Student)
        {
            var ownsCourses = await dbContext.Courses.AnyAsync(c => c.TeacherId == user.Id);
            if (ownsCourses)
            {
                return Error.Validation(
                    "User.OwnsCourses",
                    "Cannot change role to Student while this user owns courses.");
            }
        }

        var oldRole = user.Role;
        user.Role = request.Role;

        await AdminAuditHelper.RevokeUserRefreshTokensAsync(dbContext, user.Id);

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.UserRoleChanged,
            TargetType = AuditTargetType.User,
            TargetId = user.Id,
            Details = AdminAuditHelper.SerializeDetails(
                $"{user.FullName} ({user.Email})",
                $"{oldRole} -> {request.Role}"),
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();

        return await BuildAdminUserDtoAsync(user);
    }

    public async Task<ErrorOr<AdminUserDto>> SetUserActiveAsync(
        Guid actorUserId,
        Guid targetUserId,
        UpdateUserActiveRequest request)
    {
        if (actorUserId == targetUserId)
            return Error.Validation("Admin.SelfAction", "You cannot disable your own account.");

        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == targetUserId);
        if (user is null)
            return Error.NotFound("User.NotFound", "User was not found.");

        if (user.Role == UserRole.Admin)
            return Error.Forbidden("Admin.ProtectedUser", "Admin accounts cannot be disabled.");

        if (user.IsActive == request.IsActive)
            return await BuildAdminUserDtoAsync(user);

        user.IsActive = request.IsActive;

        if (!request.IsActive)
        {
            await AdminAuditHelper.RevokeUserRefreshTokensAsync(dbContext, user.Id);
        }

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = request.IsActive ? AuditAction.UserEnabled : AuditAction.UserDisabled,
            TargetType = AuditTargetType.User,
            TargetId = user.Id,
            Details = AdminAuditHelper.SerializeDetails(
                $"{user.FullName} ({user.Email})",
                request.IsActive ? "Account re-enabled" : "Account disabled and sessions revoked"),
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();

        return await BuildAdminUserDtoAsync(user);
    }

    private async Task<AdminUserDto> BuildAdminUserDtoAsync(AppUser user)
    {
        var coursesCount = await dbContext.Courses.CountAsync(c => c.TeacherId == user.Id);
        var enrollmentsCount = await dbContext.Enrollments.CountAsync(e => e.StudentId == user.Id);
        var certificatesCount = await dbContext.Certificates.CountAsync(c => c.StudentId == user.Id);

        return new AdminUserDto(
            user.Id,
            user.FullName,
            user.Email,
            user.Role,
            user.IsActive,
            coursesCount,
            enrollmentsCount,
            certificatesCount,
            user.CreatedAt);
    }
}