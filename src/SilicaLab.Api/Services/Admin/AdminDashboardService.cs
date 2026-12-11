using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminDashboardService
{
    Task<ErrorOr<AdminDashboardDto>> GetDashboardAsync();
}

public class AdminDashboardService(AppDbContext dbContext) : IAdminDashboardService
{
    public async Task<ErrorOr<AdminDashboardDto>> GetDashboardAsync()
    {
        var totalUsers = await dbContext.Users.AsNoTracking().CountAsync();
        var activeUsers = await dbContext.Users.AsNoTracking().CountAsync(u => u.IsActive);

        var totalCourses = await dbContext.Courses.AsNoTracking().CountAsync();
        var publishedCourses = await dbContext.Courses.AsNoTracking().CountAsync(c => c.Status == CourseStatus.Published);

        var totalEnrollments = await dbContext.Enrollments.AsNoTracking().CountAsync();
        var validCertificates = await dbContext.Certificates.AsNoTracking().CountAsync(c => c.RevokedAt == null);

        var courseStatusCounts = await dbContext.Courses
            .AsNoTracking()
            .GroupBy(c => c.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count);

        var coursesByStatus = Enum.GetValues<CourseStatus>()
            .Select(status => new AdminCountItemDto(
                status.ToString(),
                courseStatusCounts.GetValueOrDefault(status, 0)))
            .ToList();

        var roleCounts = await dbContext.Users
            .AsNoTracking()
            .GroupBy(u => u.Role)
            .Select(g => new { Role = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Role, x => x.Count);

        var usersByRole = new List<AdminCountItemDto>
        {
            new("Students", roleCounts.GetValueOrDefault(UserRole.Student, 0)),
            new("Teachers", roleCounts.GetValueOrDefault(UserRole.Teacher, 0)),
            new("Admins", roleCounts.GetValueOrDefault(UserRole.Admin, 0)),
        };

        var recentRaw = await dbContext.AuditLogs
            .AsNoTracking()
            .Include(a => a.ActorUser)
            .OrderByDescending(a => a.CreatedAt)
            .Take(5)
            .ToListAsync();

        var recentActivity = await AdminAuditHelper.MapEntriesAsync(dbContext, recentRaw);

        return new AdminDashboardDto(
            totalUsers,
            activeUsers,
            totalCourses,
            publishedCourses,
            totalEnrollments,
            validCertificates,
            coursesByStatus,
            usersByRole,
            recentActivity);
    }
}