using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminCourseService
{
    Task<ErrorOr<IReadOnlyList<AdminCourseDto>>> GetCoursesAsync();
    Task<ErrorOr<AdminCourseDto>> SuspendCourseAsync(Guid actorUserId, Guid courseId, SuspendCourseRequest request);
    Task<ErrorOr<AdminCourseDto>> RestoreCourseAsync(Guid actorUserId, Guid courseId);
}

public class AdminCourseService(AppDbContext dbContext) : IAdminCourseService
{
    public async Task<ErrorOr<IReadOnlyList<AdminCourseDto>>> GetCoursesAsync()
    {
        var courses = await dbContext.Courses
            .AsNoTracking()
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new AdminCourseDto(
                c.Id,
                c.Title,
                c.Category.Name,
                c.Teacher.FullName,
                c.Level,
                c.Status,
                c.SuspensionReason,
                dbContext.Enrollments.Count(e => e.CourseId == c.Id),
                c.CreatedAt))
            .ToListAsync();

        return courses;
    }

    public async Task<ErrorOr<AdminCourseDto>> SuspendCourseAsync(
        Guid actorUserId,
        Guid courseId,
        SuspendCourseRequest request)
    {
        var reason = request.Reason?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(reason))
            return Error.Validation("Course.SuspensionReasonRequired", "A suspension reason is required.");

        if (reason.Length > 500)
            return Error.Validation("Course.SuspensionReasonTooLong", "Suspension reason must be 500 characters or fewer.");

        var course = await dbContext.Courses
            .Include(c => c.Category)
            .Include(c => c.Teacher)
            .FirstOrDefaultAsync(c => c.Id == courseId);

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (course.Status == CourseStatus.Suspended)
            return Error.Validation("Course.AlreadySuspended", "Course is already suspended.");

        var now = DateTimeOffset.UtcNow;
        course.Status = CourseStatus.Suspended;
        course.SuspendedAt = now;
        course.SuspendedByUserId = actorUserId;
        course.SuspensionReason = reason;
        course.UpdatedAt = now;

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CourseSuspended,
            TargetType = AuditTargetType.Course,
            TargetId = course.Id,
            Details = AdminAuditHelper.SerializeDetails(course.Title, reason),
            CreatedAt = now
        });

        await dbContext.SaveChangesAsync();

        var studentsCount = await dbContext.Enrollments.CountAsync(e => e.CourseId == course.Id);

        return new AdminCourseDto(
            course.Id,
            course.Title,
            course.Category.Name,
            course.Teacher.FullName,
            course.Level,
            course.Status,
            course.SuspensionReason,
            studentsCount,
            course.CreatedAt);
    }

    public async Task<ErrorOr<AdminCourseDto>> RestoreCourseAsync(Guid actorUserId, Guid courseId)
    {
        var course = await dbContext.Courses
            .Include(c => c.Category)
            .Include(c => c.Teacher)
            .FirstOrDefaultAsync(c => c.Id == courseId);

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (course.Status != CourseStatus.Suspended)
            return Error.Validation("Course.NotSuspended", "Only suspended courses can be restored.");

        var now = DateTimeOffset.UtcNow;
        course.Status = CourseStatus.Unpublished;
        course.SuspendedAt = null;
        course.SuspendedByUserId = null;
        course.SuspensionReason = null;
        course.UpdatedAt = now;

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CourseRestored,
            TargetType = AuditTargetType.Course,
            TargetId = course.Id,
            Details = AdminAuditHelper.SerializeDetails(course.Title, "Restored to Unpublished"),
            CreatedAt = now
        });

        await dbContext.SaveChangesAsync();

        var studentsCount = await dbContext.Enrollments.CountAsync(e => e.CourseId == course.Id);

        return new AdminCourseDto(
            course.Id,
            course.Title,
            course.Category.Name,
            course.Teacher.FullName,
            course.Level,
            course.Status,
            course.SuspensionReason,
            studentsCount,
            course.CreatedAt);
    }
}