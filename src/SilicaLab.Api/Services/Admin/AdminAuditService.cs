using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminAuditService
{
    Task<ErrorOr<IReadOnlyList<AdminAuditEntryDto>>> GetAuditLogsAsync(AdminAuditQueryParams query);
}

public class AdminAuditService(AppDbContext dbContext) : IAdminAuditService
{
    public async Task<ErrorOr<IReadOnlyList<AdminAuditEntryDto>>> GetAuditLogsAsync(AdminAuditQueryParams query)
    {
        var q = dbContext.AuditLogs
            .AsNoTracking()
            .Include(a => a.ActorUser)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Action) &&
            !string.Equals(query.Action, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<AuditAction>(query.Action, ignoreCase: true, out var parsedAction))
        {
            q = q.Where(a => a.Action == parsedAction);
        }

        if (query.Days is > 0)
        {
            var cutoff = DateTimeOffset.UtcNow.AddDays(-query.Days.Value);
            q = q.Where(a => a.CreatedAt >= cutoff);
        }

        var rawEntries = await q
            .OrderByDescending(a => a.CreatedAt)
            .Take(250)
            .ToListAsync();

        var mapped = await AdminAuditHelper.MapEntriesAsync(dbContext, rawEntries);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            mapped = mapped
                .Where(e =>
                    e.Actor.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    e.Target.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    e.Details.Contains(term, StringComparison.OrdinalIgnoreCase))
                .ToList();
        }

        return mapped;
    }
}