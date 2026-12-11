using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminCertificateService
{
    Task<ErrorOr<IReadOnlyList<AdminCertificateDto>>> GetCertificatesAsync();
    Task<ErrorOr<AdminCertificateDto>> RevokeCertificateAsync(Guid actorUserId, string code, RevokeCertificateRequest request);
    Task<ErrorOr<AdminCertificateDto>> RestoreCertificateAsync(Guid actorUserId, string code);
}

public class AdminCertificateService(AppDbContext dbContext) : IAdminCertificateService
{
    public async Task<ErrorOr<IReadOnlyList<AdminCertificateDto>>> GetCertificatesAsync()
    {
        var certificates = await dbContext.Certificates
            .AsNoTracking()
            .OrderByDescending(c => c.IssuedAt)
            .Select(c => new AdminCertificateDto(
                c.Id,
                c.Code,
                c.StudentName,
                c.CourseTitle,
                c.ScorePercent,
                c.IssuedAt,
                c.RevokedAt != null,
                c.RevokedAt,
                c.RevocationReason))
            .ToListAsync();

        return certificates;
    }

    public async Task<ErrorOr<AdminCertificateDto>> RevokeCertificateAsync(
        Guid actorUserId,
        string code,
        RevokeCertificateRequest request)
    {
        var reason = request.Reason?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(reason))
            return Error.Validation("Certificate.RevocationReasonRequired", "A revocation reason is required.");

        if (reason.Length > 300)
            return Error.Validation("Certificate.RevocationReasonTooLong", "Revocation reason must be 300 characters or fewer.");

        var normalizedCode = code.Trim().ToUpperInvariant();
        var cert = await dbContext.Certificates.FirstOrDefaultAsync(c => c.Code == normalizedCode);
        if (cert is null)
            return Error.NotFound("Certificate.NotFound", "Certificate was not found.");

        if (cert.RevokedAt is not null)
            return Error.Validation("Certificate.AlreadyRevoked", "Certificate is already revoked.");

        var now = DateTimeOffset.UtcNow;
        cert.RevokedAt = now;
        cert.RevokedByUserId = actorUserId;
        cert.RevocationReason = reason;

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CertificateRevoked,
            TargetType = AuditTargetType.Certificate,
            TargetId = cert.Id,
            Details = AdminAuditHelper.SerializeDetails($"{cert.Code} ({cert.StudentName})", reason),
            CreatedAt = now
        });

        await dbContext.SaveChangesAsync();

        return new AdminCertificateDto(
            cert.Id,
            cert.Code,
            cert.StudentName,
            cert.CourseTitle,
            cert.ScorePercent,
            cert.IssuedAt,
            true,
            cert.RevokedAt,
            cert.RevocationReason);
    }

    public async Task<ErrorOr<AdminCertificateDto>> RestoreCertificateAsync(Guid actorUserId, string code)
    {
        var normalizedCode = code.Trim().ToUpperInvariant();
        var cert = await dbContext.Certificates.FirstOrDefaultAsync(c => c.Code == normalizedCode);
        if (cert is null)
            return Error.NotFound("Certificate.NotFound", "Certificate was not found.");

        if (cert.RevokedAt is null)
            return Error.Validation("Certificate.NotRevoked", "Certificate is not revoked.");

        var now = DateTimeOffset.UtcNow;
        cert.RevokedAt = null;
        cert.RevokedByUserId = null;
        cert.RevocationReason = null;

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CertificateRestored,
            TargetType = AuditTargetType.Certificate,
            TargetId = cert.Id,
            Details = AdminAuditHelper.SerializeDetails(
                $"{cert.Code} ({cert.StudentName})",
                "Certificate restored to Valid"),
            CreatedAt = now
        });

        await dbContext.SaveChangesAsync();

        return new AdminCertificateDto(
            cert.Id,
            cert.Code,
            cert.StudentName,
            cert.CourseTitle,
            cert.ScorePercent,
            cert.IssuedAt,
            false,
            null,
            null);
    }
}