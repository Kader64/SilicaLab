using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Student;

public interface IStudentLessonService
{
    Task<ErrorOr<CourseLessonsDto>> GetCourseLessonsAsync(Guid courseId, Guid userId, bool isAdmin);
    Task<ErrorOr<LessonDetailDto>> GetLessonByIdAsync(Guid courseId, Guid lessonId, Guid userId, bool isAdmin);
    Task<ErrorOr<LessonCompletionDto>> ToggleLessonCompletionAsync(Guid courseId, Guid lessonId, Guid studentId, bool completed);
}

public class StudentLessonService(AppDbContext dbContext) : IStudentLessonService
{
    public async Task<ErrorOr<CourseLessonsDto>> GetCourseLessonsAsync(Guid courseId, Guid userId, bool isAdmin)
    {
        var course = await dbContext.Courses
            .AsNoTracking()
            .Where(c => c.Id == courseId)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.TeacherId,
                c.Status
            })
            .FirstOrDefaultAsync();

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        var isOwnerOrAdmin = isAdmin || course.TeacherId == userId;

        var enrollmentId = await dbContext.Enrollments
            .AsNoTracking()
            .Where(e => e.CourseId == courseId && e.StudentId == userId)
            .Select(e => (Guid?)e.Id)
            .FirstOrDefaultAsync();

        if (!isOwnerOrAdmin)
        {
            if (course.Status != CourseStatus.Published)
                return Error.NotFound("Course.NotFound", "Course was not found.");

            if (enrollmentId is null)
                return Error.Forbidden("Lesson.NotEnrolled", "You must enroll in this course to access its lessons.");
        }

        var completedLessonIds = enrollmentId.HasValue
            ? await dbContext.LessonProgress
                .AsNoTracking()
                .Where(lp => lp.EnrollmentId == enrollmentId.Value)
                .Select(lp => lp.LessonId)
                .ToHashSetAsync()
            : [];

        var hasPassedExam = enrollmentId.HasValue && await dbContext.ExamAttempts
            .AsNoTracking()
            .AnyAsync(a => a.EnrollmentId == enrollmentId.Value && a.Passed == true);

        var lessons = await dbContext.Lessons
            .AsNoTracking()
            .Where(l => l.CourseId == courseId)
            .OrderBy(l => l.Order)
            .Select(l => new LessonDetailDto(
                l.Id,
                l.CourseId,
                l.Title,
                l.Order,
                l.Content,
                l.VideoUrl,
                completedLessonIds.Contains(l.Id)
            ))
            .ToListAsync();

        var totalLessons = lessons.Count;
        var completedCount = lessons.Count(l => l.IsCompleted);
        var isExamUnlocked = totalLessons > 0 && completedCount == totalLessons;

        return new CourseLessonsDto(
            course.Id,
            course.Title,
            totalLessons,
            completedCount,
            isExamUnlocked,
            hasPassedExam,
            lessons
        );
    }

    public async Task<ErrorOr<LessonDetailDto>> GetLessonByIdAsync(Guid courseId, Guid lessonId, Guid userId, bool isAdmin)
    {
        var course = await dbContext.Courses
            .AsNoTracking()
            .Where(c => c.Id == courseId)
            .Select(c => new { c.Id, c.TeacherId, c.Status })
            .FirstOrDefaultAsync();

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        var isOwnerOrAdmin = isAdmin || course.TeacherId == userId;

        var enrollmentId = await dbContext.Enrollments
            .AsNoTracking()
            .Where(e => e.CourseId == courseId && e.StudentId == userId)
            .Select(e => (Guid?)e.Id)
            .FirstOrDefaultAsync();

        if (!isOwnerOrAdmin)
        {
            if (course.Status != CourseStatus.Published)
                return Error.NotFound("Course.NotFound", "Course was not found.");

            if (enrollmentId is null)
                return Error.Forbidden("Lesson.NotEnrolled", "You must enroll in this course to view this lesson.");
        }

        var lesson = await dbContext.Lessons
            .AsNoTracking()
            .FirstOrDefaultAsync(l => l.Id == lessonId && l.CourseId == courseId);

        if (lesson is null)
            return Error.NotFound("Lesson.NotFound", "Lesson was not found.");

        var isCompleted = enrollmentId.HasValue && await dbContext.LessonProgress
            .AsNoTracking()
            .AnyAsync(lp => lp.EnrollmentId == enrollmentId.Value && lp.LessonId == lessonId);

        return new LessonDetailDto(
            lesson.Id,
            lesson.CourseId,
            lesson.Title,
            lesson.Order,
            lesson.Content,
            lesson.VideoUrl,
            isCompleted
        );
    }

    public async Task<ErrorOr<LessonCompletionDto>> ToggleLessonCompletionAsync(
        Guid courseId,
        Guid lessonId,
        Guid studentId,
        bool completed)
    {
        var enrollment = await dbContext.Enrollments
            .FirstOrDefaultAsync(e => e.CourseId == courseId && e.StudentId == studentId);

        if (enrollment is null)
            return Error.Forbidden("Lesson.NotEnrolled", "You must enroll in this course to track lesson progress.");

        var lessonExists = await dbContext.Lessons
            .AsNoTracking()
            .AnyAsync(l => l.Id == lessonId && l.CourseId == courseId);

        if (!lessonExists)
            return Error.NotFound("Lesson.NotFound", "Lesson was not found.");

        var existingProgress = await dbContext.LessonProgress
            .FirstOrDefaultAsync(lp => lp.EnrollmentId == enrollment.Id && lp.LessonId == lessonId);

        if (completed && existingProgress is null)
        {
            dbContext.LessonProgress.Add(new LessonProgress
            {
                Id = Guid.CreateVersion7(),
                EnrollmentId = enrollment.Id,
                LessonId = lessonId,
                CompletedAt = DateTimeOffset.UtcNow
            });
            await dbContext.SaveChangesAsync();
        }
        else if (!completed && existingProgress is not null)
        {
            var hasPassedExam = await dbContext.ExamAttempts
                .AsNoTracking()
                .AnyAsync(a => a.EnrollmentId == enrollment.Id && a.Passed == true);

            if (hasPassedExam)
            {
                return Error.Validation("Lesson.ExamAlreadyPassed", "Lessons cannot be unmarked after passing the final exam.");
            }

            dbContext.LessonProgress.Remove(existingProgress);
            await dbContext.SaveChangesAsync();
        }

        var totalLessons = await dbContext.Lessons
            .AsNoTracking()
            .CountAsync(l => l.CourseId == courseId);

        var completedLessons = await dbContext.LessonProgress
            .AsNoTracking()
            .CountAsync(lp => lp.EnrollmentId == enrollment.Id);

        var isExamUnlocked = totalLessons > 0 && completedLessons == totalLessons;

        return new LessonCompletionDto(
            lessonId,
            completed,
            completedLessons,
            totalLessons,
            isExamUnlocked
        );
    }
}