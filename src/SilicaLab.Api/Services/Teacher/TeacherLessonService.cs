using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Teacher;

public interface ITeacherLessonService
{
    Task<ErrorOr<LessonDetailDto>> CreateLessonAsync(Guid courseId, Guid teacherId, bool isAdmin, CreateLessonRequest request);
    Task<ErrorOr<LessonDetailDto>> UpdateLessonAsync(Guid courseId, Guid lessonId, Guid teacherId, bool isAdmin, UpdateLessonRequest request);
    Task<ErrorOr<Deleted>> DeleteLessonAsync(Guid courseId, Guid lessonId, Guid teacherId, bool isAdmin);
    Task<ErrorOr<List<LessonOverviewDto>>> ReorderLessonsAsync(Guid courseId, Guid teacherId, bool isAdmin, ReorderLessonsRequest request);
}

public class TeacherLessonService(AppDbContext dbContext) : ITeacherLessonService
{
    private static readonly HashSet<string> AllowedVideoHosts = new(StringComparer.OrdinalIgnoreCase)
    {
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "vimeo.com",
        "www.vimeo.com",
        "player.vimeo.com"
    };

    public async Task<ErrorOr<LessonDetailDto>> CreateLessonAsync(
        Guid courseId,
        Guid teacherId,
        bool isAdmin,
        CreateLessonRequest request)
    {
        var course = await dbContext.Courses.FirstOrDefaultAsync(c => c.Id == courseId);
        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to modify this course.");

        if (course.Status == CourseStatus.Suspended && !isAdmin)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be modified.");

        var videoValidation = ValidateVideoUrl(request.VideoUrl);
        if (videoValidation.IsError)
            return videoValidation.Errors;

        var maxOrder = await dbContext.Lessons
            .Where(l => l.CourseId == courseId)
            .Select(l => (int?)l.Order)
            .MaxAsync() ?? 0;

        var lesson = new Lesson
        {
            Id = Guid.CreateVersion7(),
            CourseId = courseId,
            Title = request.Title.Trim(),
            Order = maxOrder + 1,
            Content = request.Content.Trim(),
            VideoUrl = string.IsNullOrWhiteSpace(request.VideoUrl) ? null : request.VideoUrl.Trim()
        };

        course.UpdatedAt = DateTimeOffset.UtcNow;
        dbContext.Lessons.Add(lesson);
        await dbContext.SaveChangesAsync();

        return new LessonDetailDto(
            lesson.Id,
            lesson.CourseId,
            lesson.Title,
            lesson.Order,
            lesson.Content,
            lesson.VideoUrl,
            IsCompleted: false
        );
    }

    public async Task<ErrorOr<LessonDetailDto>> UpdateLessonAsync(
        Guid courseId,
        Guid lessonId,
        Guid teacherId,
        bool isAdmin,
        UpdateLessonRequest request)
    {
        var course = await dbContext.Courses.FirstOrDefaultAsync(c => c.Id == courseId);
        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to modify this course.");

        if (course.Status == CourseStatus.Suspended && !isAdmin)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be modified.");

        var videoValidation = ValidateVideoUrl(request.VideoUrl);
        if (videoValidation.IsError)
            return videoValidation.Errors;

        var lesson = await dbContext.Lessons
            .FirstOrDefaultAsync(l => l.Id == lessonId && l.CourseId == courseId);

        if (lesson is null)
            return Error.NotFound("Lesson.NotFound", "Lesson was not found.");

        lesson.Title = request.Title.Trim();
        lesson.Content = request.Content.Trim();
        lesson.VideoUrl = string.IsNullOrWhiteSpace(request.VideoUrl) ? null : request.VideoUrl.Trim();
        course.UpdatedAt = DateTimeOffset.UtcNow;

        await dbContext.SaveChangesAsync();

        return new LessonDetailDto(
            lesson.Id,
            lesson.CourseId,
            lesson.Title,
            lesson.Order,
            lesson.Content,
            lesson.VideoUrl,
            IsCompleted: false
        );
    }

    public async Task<ErrorOr<Deleted>> DeleteLessonAsync(
        Guid courseId,
        Guid lessonId,
        Guid teacherId,
        bool isAdmin)
    {
        var course = await dbContext.Courses.FirstOrDefaultAsync(c => c.Id == courseId);
        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to modify this course.");

        if (course.Status == CourseStatus.Suspended && !isAdmin)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be modified.");

        var lessons = await dbContext.Lessons
            .Where(l => l.CourseId == courseId)
            .OrderBy(l => l.Order)
            .ToListAsync();

        var target = lessons.FirstOrDefault(l => l.Id == lessonId);
        if (target is null)
            return Error.NotFound("Lesson.NotFound", "Lesson was not found.");

        if (course.Status == CourseStatus.Published && lessons.Count <= 1)
            return Error.Validation("Lesson.MinimumRequired", "A published course must contain at least one lesson.");

        dbContext.Lessons.Remove(target);
        lessons.Remove(target);

        for (var i = 0; i < lessons.Count; i++)
        {
            lessons[i].Order = i + 1;
        }

        course.UpdatedAt = DateTimeOffset.UtcNow;
        await dbContext.SaveChangesAsync();

        return Result.Deleted;
    }

    public async Task<ErrorOr<List<LessonOverviewDto>>> ReorderLessonsAsync(
        Guid courseId,
        Guid teacherId,
        bool isAdmin,
        ReorderLessonsRequest request)
    {
        var course = await dbContext.Courses.FirstOrDefaultAsync(c => c.Id == courseId);
        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to modify this course.");

        if (course.Status == CourseStatus.Suspended && !isAdmin)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be modified.");

        var lessons = await dbContext.Lessons
            .Where(l => l.CourseId == courseId)
            .ToListAsync();

        var distinctIds = request.LessonIds.Distinct().ToList();
        if (distinctIds.Count != lessons.Count || !lessons.All(l => distinctIds.Contains(l.Id)))
            return Error.Validation("Lesson.InvalidOrder", "Reorder list must include every lesson in the course exactly once.");

        var lessonLookup = lessons.ToDictionary(l => l.Id);
        for (var i = 0; i < distinctIds.Count; i++)
        {
            lessonLookup[distinctIds[i]].Order = i + 1;
        }

        course.UpdatedAt = DateTimeOffset.UtcNow;
        await dbContext.SaveChangesAsync();

        return distinctIds
            .Select(id => lessonLookup[id])
            .Select(l => new LessonOverviewDto(
                l.Id,
                l.Title,
                l.Order,
                !string.IsNullOrWhiteSpace(l.VideoUrl)
            ))
            .ToList();
    }

    private static ErrorOr<Success> ValidateVideoUrl(string? videoUrl)
    {
        if (string.IsNullOrWhiteSpace(videoUrl))
            return Result.Success;

        if (!Uri.TryCreate(videoUrl.Trim(), UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps ||
            !AllowedVideoHosts.Contains(uri.Host))
        {
            return Error.Validation(
                "Lesson.InvalidVideoUrl",
                "Video URL must be a valid HTTPS link from YouTube or Vimeo.");
        }

        return Result.Success;
    }
}