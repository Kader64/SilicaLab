using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

internal static class AdminAuditHelper
{
    public static string SerializeDetails(string targetName, string summary) =>
        JsonSerializer.Serialize(new { targetName, summary });

    public static async Task RevokeUserRefreshTokensAsync(AppDbContext dbContext, Guid userId)
    {
        var now = DateTimeOffset.UtcNow;
        var activeTokens = await dbContext.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null && t.ExpiresAt > now)
            .ToListAsync();

        foreach (var token in activeTokens)
        {
            token.RevokedAt = now;
        }
    }

    public static async Task<List<AdminAuditEntryDto>> MapEntriesAsync(
        AppDbContext dbContext,
        List<AuditLog> entries)
    {
        if (entries.Count == 0)
            return [];

        var userIds = entries.Where(e => e.TargetType == AuditTargetType.User).Select(e => e.TargetId).Distinct().ToList();
        var courseIds = entries.Where(e => e.TargetType == AuditTargetType.Course).Select(e => e.TargetId).Distinct().ToList();
        var certIds = entries.Where(e => e.TargetType == AuditTargetType.Certificate).Select(e => e.TargetId).Distinct().ToList();
        var catIds = entries.Where(e => e.TargetType == AuditTargetType.Category).Select(e => e.TargetId).Distinct().ToList();

        var usersMap = userIds.Count > 0
            ? await dbContext.Users.AsNoTracking()
                .Where(u => userIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => $"{u.FullName} ({u.Email})")
            : [];

        var coursesMap = courseIds.Count > 0
            ? await dbContext.Courses.AsNoTracking()
                .Where(c => courseIds.Contains(c.Id))
                .ToDictionaryAsync(c => c.Id, c => c.Title)
            : [];

        var certsMap = certIds.Count > 0
            ? await dbContext.Certificates.AsNoTracking()
                .Where(c => certIds.Contains(c.Id))
                .ToDictionaryAsync(c => c.Id, c => $"{c.Code} ({c.StudentName})")
            : [];

        var catsMap = catIds.Count > 0
            ? await dbContext.Categories.AsNoTracking()
                .Where(c => catIds.Contains(c.Id))
                .ToDictionaryAsync(c => c.Id, c => c.Name)
            : [];

        var results = new List<AdminAuditEntryDto>(entries.Count);

        foreach (var entry in entries)
        {
            var (parsedTarget, parsedSummary) = ParseDetails(entry.Details);

            var fallbackTarget = entry.TargetType switch
            {
                AuditTargetType.User => usersMap.GetValueOrDefault(entry.TargetId),
                AuditTargetType.Course => coursesMap.GetValueOrDefault(entry.TargetId),
                AuditTargetType.Certificate => certsMap.GetValueOrDefault(entry.TargetId),
                AuditTargetType.Category => catsMap.GetValueOrDefault(entry.TargetId),
                _ => null
            };

            var target = !string.IsNullOrWhiteSpace(parsedTarget)
                ? parsedTarget
                : fallbackTarget ?? entry.TargetId.ToString();

            var actorName = entry.ActorUser is not null
                ? entry.ActorUser.FullName
                : "Admin";

            results.Add(new AdminAuditEntryDto(
                entry.Id,
                actorName,
                entry.Action.ToString(),
                entry.TargetType.ToString(),
                entry.TargetId,
                target,
                parsedSummary,
                entry.CreatedAt));
        }

        return results;
    }

    private static (string? TargetName, string Summary) ParseDetails(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return (null, string.Empty);

        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            string? targetName = root.TryGetProperty("targetName", out var targetProp)
                ? targetProp.GetString()
                : null;

            string summary = root.TryGetProperty("summary", out var summaryProp)
                ? summaryProp.GetString() ?? string.Empty
                : json;

            return (targetName, summary);
        }
        catch (JsonException)
        {
            return (null, json);
        }
    }
}