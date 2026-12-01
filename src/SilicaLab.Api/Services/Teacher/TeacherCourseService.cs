using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Services.Student;

namespace SilicaLab.Api.Services.Teacher;

public interface ITeacherCourseService
{
    Task<ErrorOr<List<TeacherCourseSummaryDto>>> GetMyCoursesAsync(Guid teacherId);
    Task<ErrorOr<CourseDetailDto>> CreateCourseAsync(Guid teacherId, CreateCourseRequest request);
    Task<ErrorOr<CourseDetailDto>> UpdateCourseAsync(Guid courseId, Guid teacherId, UpdateCourseRequest request);
    Task<ErrorOr<CoursePublishCheckDto>> GetPublishCheckAsync(Guid courseId, Guid teacherId);
    Task<ErrorOr<CourseDetailDto>> PublishCourseAsync(Guid courseId, Guid teacherId);
    Task<ErrorOr<CourseDetailDto>> UnpublishCourseAsync(Guid courseId, Guid teacherId);
}

public class TeacherCourseService(AppDbContext dbContext, IStudentCourseService courseService) : ITeacherCourseService
{
    public async Task<ErrorOr<List<TeacherCourseSummaryDto>>> GetMyCoursesAsync(Guid teacherId)
    {
        var courses = await dbContext.Courses
            .AsNoTracking()
            .Where(c => c.TeacherId == teacherId)
            .OrderByDescending(c => c.UpdatedAt)
            .Select(c => new TeacherCourseSummaryDto(
                c.Id,
                c.Title,
                c.Category.Name,
                c.Level.ToString(),
                c.Status.ToString(),
                c.SuspensionReason,
                c.Lessons.Count,
                dbContext.Enrollments.Count(e => e.CourseId == c.Id),
                c.CreatedAt,
                c.UpdatedAt,
                c.PublishedAt
            ))
            .ToListAsync();

        return courses;
    }

    public async Task<ErrorOr<CourseDetailDto>> CreateCourseAsync(Guid teacherId, CreateCourseRequest request)
    {
        var validationError = await ValidateCoursePayloadAsync(
            request.Title,
            request.Description,
            request.CategoryId,
            request.CoverType,
            request.CoverGradient,
            request.CoverIcon,
            request.ThumbnailUrl);

        if (validationError.HasValue)
            return validationError.Value;

        var now = DateTimeOffset.UtcNow;
        var courseId = Guid.CreateVersion7();

        var course = new Course
        {
            Id = courseId,
            TeacherId = teacherId,
            CategoryId = request.CategoryId,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Level = request.Level,
            Status = CourseStatus.Draft,
            CoverType = request.CoverType,
            CoverGradient = request.CoverGradient?.Trim() ?? string.Empty,
            CoverIcon = request.CoverIcon?.Trim() ?? string.Empty,
            ThumbnailUrl = request.CoverType == CoverType.Image ? request.ThumbnailUrl!.Trim() : null,
            CreatedAt = now,
            UpdatedAt = now,
            Exam = new Exam
            {
                Id = Guid.CreateVersion7(),
                CourseId = courseId,
                PassMarkPercent = 70,
                MaxFocusLosses = 3
            }
        };

        dbContext.Courses.Add(course);
        await dbContext.SaveChangesAsync();

        return await courseService.GetCourseByIdAsync(course.Id, teacherId, isAdmin: false);
    }

    public async Task<ErrorOr<CourseDetailDto>> UpdateCourseAsync(
        Guid courseId,
        Guid teacherId,
        UpdateCourseRequest request)
    {
        var course = await dbContext.Courses
            .FirstOrDefaultAsync(c => c.Id == courseId);

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (course.TeacherId != teacherId)
            return Error.Forbidden("Course.NotOwner", "You can only edit your own courses.");

        if (course.Status == CourseStatus.Suspended)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be edited.");

        var validationError = await ValidateCoursePayloadAsync(
            request.Title,
            request.Description,
            request.CategoryId,
            request.CoverType,
            request.CoverGradient,
            request.CoverIcon,
            request.ThumbnailUrl);

        if (validationError.HasValue)
            return validationError.Value;

        course.Title = request.Title.Trim();
        course.Description = request.Description.Trim();
        course.CategoryId = request.CategoryId;
        course.Level = request.Level;
        course.CoverType = request.CoverType;
        course.CoverGradient = request.CoverType == CoverType.Gradient ? request.CoverGradient!.Trim() : string.Empty;
        course.CoverIcon = request.CoverType == CoverType.Gradient ? request.CoverIcon!.Trim() : string.Empty;
        course.ThumbnailUrl = request.CoverType == CoverType.Image ? request.ThumbnailUrl!.Trim() : null;
        course.UpdatedAt = DateTimeOffset.UtcNow;

        await dbContext.SaveChangesAsync();

        return await courseService.GetCourseByIdAsync(course.Id, teacherId, isAdmin: false);
    }

    public async Task<ErrorOr<CoursePublishCheckDto>> GetPublishCheckAsync(Guid courseId, Guid teacherId)
    {
        var course = await dbContext.Courses
            .AsNoTracking()
            .Where(c => c.Id == courseId)
            .Select(c => new
            {
                c.Id,
                c.TeacherId,
                c.Title,
                c.Description,
                c.Status,
                LessonsCount = c.Lessons.Count,
                ActiveQuestions = c.Exam == null
                    ? null
                    : c.Exam.Questions
                        .Where(q => !q.IsArchived)
                        .Select(q => new
                        {
                            ActiveAnswersCount = q.Answers.Count(a => !a.IsArchived),
                            CorrectAnswersCount = q.Answers.Count(a => !a.IsArchived && a.IsCorrect)
                        })
                        .ToList()
            })
            .FirstOrDefaultAsync();

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (course.TeacherId != teacherId)
            return Error.Forbidden("Course.NotOwner", "You can only inspect your own courses.");

        var hasDetails = !string.IsNullOrWhiteSpace(course.Title) &&
                         !string.IsNullOrWhiteSpace(course.Description);
        var hasLesson = course.LessonsCount > 0;
        var questions = course.ActiveQuestions ?? [];
        var hasQuestion = questions.Count > 0;
        var hasValidAnswers = hasQuestion && questions.All(q =>
            q.ActiveAnswersCount is >= 2 and <= 6 &&
            q.CorrectAnswersCount == 1);

        var checklist = new List<PublishChecklistItemDto>
        {
            new("Title and description are filled in", hasDetails),
            new("At least one lesson", hasLesson),
            new("The final exam has at least one question", hasQuestion),
            new("Every question has 2-6 answers and one correct answer", hasValidAnswers)
        };

        var canPublish = course.Status != CourseStatus.Suspended && checklist.All(item => item.Ok);

        return new CoursePublishCheckDto(
            course.Id,
            course.Status.ToString(),
            canPublish,
            checklist
        );
    }

    public async Task<ErrorOr<CourseDetailDto>> PublishCourseAsync(Guid courseId, Guid teacherId)
    {
        var checkResult = await GetPublishCheckAsync(courseId, teacherId);
        if (checkResult.IsError)
            return checkResult.Errors;

        var check = checkResult.Value;
        if (check.Status == nameof(CourseStatus.Suspended))
            return Error.Validation("Course.Suspended", "Suspended courses cannot be published.");

        if (!check.CanPublish)
        {
            var missing = check.Checklist.First(i => !i.Ok).Label;
            return Error.Validation("Course.PublishRequirementsNotMet", $"Cannot publish course: {missing}.");
        }

        var course = await dbContext.Courses.FirstAsync(c => c.Id == courseId);

        if (course.Status != CourseStatus.Published)
        {
            var now = DateTimeOffset.UtcNow;
            course.Status = CourseStatus.Published;
            course.PublishedAt ??= now;
            course.UpdatedAt = now;
            await dbContext.SaveChangesAsync();
        }

        return await courseService.GetCourseByIdAsync(course.Id, teacherId, isAdmin: false);
    }

    public async Task<ErrorOr<CourseDetailDto>> UnpublishCourseAsync(Guid courseId, Guid teacherId)
    {
        var course = await dbContext.Courses.FirstOrDefaultAsync(c => c.Id == courseId);

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (course.TeacherId != teacherId)
            return Error.Forbidden("Course.NotOwner", "You can only unpublish your own courses.");

        if (course.Status == CourseStatus.Suspended)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be unpublished.");

        if (course.Status == CourseStatus.Published)
        {
            course.Status = CourseStatus.Unpublished;
            course.UpdatedAt = DateTimeOffset.UtcNow;
            await dbContext.SaveChangesAsync();
        }

        return await courseService.GetCourseByIdAsync(course.Id, teacherId, isAdmin: false);
    }

    private async Task<Error?> ValidateCoursePayloadAsync(
        string title,
        string description,
        Guid categoryId,
        CoverType coverType,
        string? coverGradient,
        string? coverIcon,
        string? thumbnailUrl)
    {
        if (string.IsNullOrWhiteSpace(title))
            return Error.Validation("Course.TitleRequired", "Course title is required.");

        if (string.IsNullOrWhiteSpace(description))
            return Error.Validation("Course.DescriptionRequired", "Course description is required.");

        var categoryExists = await dbContext.Categories
            .AsNoTracking()
            .AnyAsync(c => c.Id == categoryId);

        if (!categoryExists)
            return Error.Validation("Course.CategoryNotFound", "Selected category does not exist.");

        if (coverType == CoverType.Gradient)
        {
            if (string.IsNullOrWhiteSpace(coverGradient) || string.IsNullOrWhiteSpace(coverIcon))
                return Error.Validation("Course.CoverGradientRequired", "Cover gradient and icon are required.");
        }
        else if (coverType == CoverType.Image)
        {
            if (string.IsNullOrWhiteSpace(thumbnailUrl) ||
                !Uri.TryCreate(thumbnailUrl.Trim(), UriKind.Absolute, out var uri) ||
                (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            {
                return Error.Validation("Course.ThumbnailUrlInvalid", "A valid http/https thumbnail URL is required.");
            }
        }

        return null;
    }
}