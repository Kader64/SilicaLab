using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Common;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Services.Admin;
using SilicaLab.Api.Services.Student;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Route("api/certificates")]
public class CertificatesController(
    ICertificateService certificateService,
    IAdminCertificateService adminCertificateService) : ControllerBase
{
    // Student
    [HttpGet("my")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> GetMyCertificates()
    {
        var result = await certificateService.GetMyCertificatesAsync(GetCurrentUserId());

        return result.Match(
            certificates => Results.Ok(certificates),
            errors => errors.ToProblem());
    }

    // Public
    [HttpGet("verify/{code}")]
    [AllowAnonymous]
    public async Task<IResult> VerifyCertificate(string code)
    {
        var result = await certificateService.VerifyCertificateAsync(code);

        return result.Match(
            verification => Results.Ok(verification),
            errors => errors.ToProblem());
    }

    [HttpGet("{code}/pdf")]
    [AllowAnonymous]
    public async Task<IResult> DownloadPdf(string code)
    {
        var result = await certificateService.GenerateCertificatePdfAsync(code);

        return result.Match(
            bytes => Results.File(
                bytes,
                contentType: "application/pdf",
                fileDownloadName: $"SilicaLab-Certificate-{code.Trim().ToUpperInvariant()}.pdf"),
            errors => errors.ToProblem());
    }

    // Admin
    [HttpGet]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> GetAllCertificates()
    {
        var result = await adminCertificateService.GetCertificatesAsync();

        return result.Match(
            certificates => Results.Ok(certificates),
            errors => errors.ToProblem());
    }

    [HttpPut("{code}/revoke")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> RevokeCertificate(string code, [FromBody] RevokeCertificateRequest request)
    {
        var result = await adminCertificateService.RevokeCertificateAsync(GetCurrentUserId(), code, request);

        return result.Match(
            certificate => Results.Ok(certificate),
            errors => errors.ToProblem());
    }

    [HttpPut("{code}/restore")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> RestoreCertificate(string code)
    {
        var result = await adminCertificateService.RestoreCertificateAsync(GetCurrentUserId(), code);

        return result.Match(
            certificate => Results.Ok(certificate),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}