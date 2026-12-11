using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Common;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Services.Admin;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Authorize(Policy = Policies.AdminOnly)]
[Route("api/admin")]
public class AdminController(
    IAdminDashboardService dashboardService,
    IAdminUserService userService,
    IAdminAuditService auditService) : ControllerBase
{
    [HttpGet("stats")]
    public async Task<IResult> GetStats()
    {
        var result = await dashboardService.GetDashboardAsync();

        return result.Match(
            dashboard => Results.Ok(dashboard),
            errors => errors.ToProblem());
    }

    [HttpGet("users")]
    public async Task<IResult> GetUsers()
    {
        var result = await userService.GetUsersAsync();

        return result.Match(
            users => Results.Ok(users),
            errors => errors.ToProblem());
    }

    [HttpPut("users/{id:guid}/role")]
    public async Task<IResult> ChangeUserRole(Guid id, [FromBody] UpdateUserRoleRequest request)
    {
        var result = await userService.ChangeUserRoleAsync(GetCurrentUserId(), id, request);

        return result.Match(
            user => Results.Ok(user),
            errors => errors.ToProblem());
    }

    [HttpPut("users/{id:guid}/active")]
    public async Task<IResult> SetUserActive(Guid id, [FromBody] UpdateUserActiveRequest request)
    {
        var result = await userService.SetUserActiveAsync(GetCurrentUserId(), id, request);

        return result.Match(
            user => Results.Ok(user),
            errors => errors.ToProblem());
    }

    [HttpGet("audit")]
    public async Task<IResult> GetAuditLogs([FromQuery] AdminAuditQueryParams query)
    {
        var result = await auditService.GetAuditLogsAsync(query);

        return result.Match(
            logs => Results.Ok(logs),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}