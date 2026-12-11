using System.Text.RegularExpressions;
using ErrorOr;
using Microsoft.EntityFrameworkCore;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using SilicaLab.Api.Data;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Student;

public interface ICertificateService
{
    Task<ErrorOr<List<MyCertificateDto>>> GetMyCertificatesAsync(Guid userId);
    Task<ErrorOr<CertificateVerificationDto>> VerifyCertificateAsync(string code);
    Task<ErrorOr<byte[]>> GenerateCertificatePdfAsync(string code);
}

public partial class CertificateService(AppDbContext dbContext) : ICertificateService
{
    [GeneratedRegex("^LH-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$")]
    private static partial Regex CertificateCodeRegex();

    public async Task<ErrorOr<List<MyCertificateDto>>> GetMyCertificatesAsync(Guid userId)
    {
        var certificates = await dbContext.Certificates
            .AsNoTracking()
            .Where(c => c.StudentId == userId)
            .OrderByDescending(c => c.IssuedAt)
            .Select(c => new MyCertificateDto(
                c.Id,
                c.Code,
                c.CourseId,
                c.StudentName,
                c.CourseTitle,
                c.TeacherName,
                c.ScorePercent,
                c.IssuedAt,
                c.RevokedAt != null,
                c.RevokedAt,
                c.RevocationReason
            ))
            .ToListAsync();

        return certificates;
    }

    public async Task<ErrorOr<CertificateVerificationDto>> VerifyCertificateAsync(string code)
    {
        var normalizedCode = code.Trim().ToUpperInvariant();

        if (!CertificateCodeRegex().IsMatch(normalizedCode))
        {
            return Error.Validation("Certificate.InvalidCodeFormat", "Certificate code must match the LH-XXXX-XXXX format.");
        }

        var certificate = await dbContext.Certificates
            .AsNoTracking()
            .Where(c => c.Code == normalizedCode)
            .Select(c => new CertificateVerificationDto(
                c.Code,
                c.RevokedAt == null,
                c.StudentName,
                c.CourseTitle,
                c.TeacherName,
                c.ScorePercent,
                c.IssuedAt,
                c.RevokedAt != null,
                c.RevokedAt,
                c.RevocationReason
            ))
            .FirstOrDefaultAsync();

        if (certificate is null)
        {
            return Error.NotFound("Certificate.NotFound", "No certificate was found for the provided verification code.");
        }

        return certificate;
    }

    public async Task<ErrorOr<byte[]>> GenerateCertificatePdfAsync(string code)
    {
        var normalizedCode = code.Trim().ToUpperInvariant();

        if (!CertificateCodeRegex().IsMatch(normalizedCode))
        {
            return Error.Validation("Certificate.InvalidCodeFormat", "Certificate code must match the LH-XXXX-XXXX format.");
        }

        var cert = await dbContext.Certificates
            .AsNoTracking()
            .Where(c => c.Code == normalizedCode)
            .Select(c => new
            {
                c.Code,
                c.StudentName,
                c.CourseTitle,
                c.TeacherName,
                c.ScorePercent,
                c.IssuedAt,
                c.RevokedAt
            })
            .FirstOrDefaultAsync();

        if (cert is null)
        {
            return Error.NotFound("Certificate.NotFound", "No certificate was found for the provided verification code.");
        }

        if (cert.RevokedAt is not null)
        {
            return Error.Validation("Certificate.Revoked", "Revoked certificates cannot be downloaded.");
        }

        var pdfBytes = Document.Create(container =>
        {
            // move to different file as template.
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(36);
                page.PageColor(Colors.White);
                page.DefaultTextStyle(x => x.FontSize(12).FontColor("#0F172A"));

                page.Content().Border(2).BorderColor("#0D9488").Padding(40).Column(col =>
                {
                    col.Spacing(14);

                    col.Item().Text("SILICALAB")
                        .FontSize(13)
                        .SemiBold()
                        .LetterSpacing(0.15f)
                        .FontColor("#0D9488");

                    col.Item().Text("Certificate of Completion")
                        .FontSize(34)
                        .Bold();

                    col.Item().PaddingTop(10).Text("This certifies that")
                        .FontSize(13)
                        .FontColor("#475569");

                    col.Item().Text(cert.StudentName)
                        .FontSize(28)
                        .Bold()
                        .FontColor("#0F172A");

                    col.Item().Text("has successfully completed the course")
                        .FontSize(13)
                        .FontColor("#475569");

                    col.Item().Text(cert.CourseTitle)
                        .FontSize(22)
                        .SemiBold()
                        .FontColor("#0F766E");

                    col.Item().Text($"Final Exam Score: {Math.Round(cert.ScorePercent)}%")
                        .FontSize(13)
                        .SemiBold();

                    col.Item().ExtendVertical();

                    col.Item().LineHorizontal(1).LineColor("#E2E8F0");

                    col.Item().PaddingTop(8).Row(row =>
                    {
                        row.RelativeItem().Column(left =>
                        {
                            left.Item().Text("Instructor").FontSize(10).FontColor("#64748B");
                            left.Item().Text(cert.TeacherName).SemiBold();
                        });

                        row.RelativeItem().Column(center =>
                        {
                            center.Item().Text("Issued On").FontSize(10).FontColor("#64748B");
                            center.Item().Text(cert.IssuedAt.ToString("MMMM d, yyyy")).SemiBold();
                        });

                        row.RelativeItem().AlignRight().Column(right =>
                        {
                            right.Item().Text("Verification Code").FontSize(10).FontColor("#64748B");
                            right.Item().Text(cert.Code).Bold().FontColor("#0D9488");
                        });
                    });
                });
            });
        }).GeneratePdf();

        return pdfBytes;
    }
}