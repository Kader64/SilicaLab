using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Common;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Services;
using SilicaLab.Api.Services.Student;
using SilicaLab.Api.Services.Teacher;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/courses/{courseId:guid}/lessons")]
public class LessonsController(
    IStudentLessonService studentLessonService,
    ITeacherLessonService teacherLessonService) : ControllerBase
{
    // Student
    [HttpGet]
    public async Task<IResult> GetCourseLessons(Guid courseId)
    {
        var result = await studentLessonService.GetCourseLessonsAsync(
            courseId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin));

        return result.Match(
            lessons => Results.Ok(lessons),
            errors => errors.ToProblem());
    }

    [HttpGet("{lessonId:guid}")]
    public async Task<IResult> GetLessonById(Guid courseId, Guid lessonId)
    {
        var result = await studentLessonService.GetLessonByIdAsync(
            courseId,
            lessonId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin));

        return result.Match(
            lesson => Results.Ok(lesson),
            errors => errors.ToProblem());
    }

    [HttpPost("{lessonId:guid}/complete")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> MarkLessonComplete(Guid courseId, Guid lessonId)
    {
        var result = await studentLessonService.ToggleLessonCompletionAsync(
            courseId,
            lessonId,
            GetCurrentUserId(),
            completed: true);

        return result.Match(
            progress => Results.Ok(progress),
            errors => errors.ToProblem());
    }

    [HttpDelete("{lessonId:guid}/complete")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> UnmarkLessonComplete(Guid courseId, Guid lessonId)
    {
        var result = await studentLessonService.ToggleLessonCompletionAsync(
            courseId,
            lessonId,
            GetCurrentUserId(),
            completed: false);

        return result.Match(
            progress => Results.Ok(progress),
            errors => errors.ToProblem());
    }

    // Teacher
    [HttpPost]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> CreateLesson(Guid courseId, [FromBody] CreateLessonRequest request)
    {
        var result = await teacherLessonService.CreateLessonAsync(
            courseId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin),
            request);

        return result.Match(
            lesson => Results.Created($"/api/courses/{courseId}/lessons/{lesson.Id}", lesson),
            errors => errors.ToProblem());
    }

    [HttpPut("{lessonId:guid}")]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> UpdateLesson(Guid courseId, Guid lessonId, [FromBody] UpdateLessonRequest request)
    {
        var result = await teacherLessonService.UpdateLessonAsync(
            courseId,
            lessonId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin),
            request);

        return result.Match(
            lesson => Results.Ok(lesson),
            errors => errors.ToProblem());
    }

    [HttpDelete("{lessonId:guid}")]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> DeleteLesson(Guid courseId, Guid lessonId)
    {
        var result = await teacherLessonService.DeleteLessonAsync(
            courseId,
            lessonId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin));

        return result.Match(
            _ => Results.NoContent(),
            errors => errors.ToProblem());
    }

    [HttpPut("reorder")]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> ReorderLessons(Guid courseId, [FromBody] ReorderLessonsRequest request)
    {
        var result = await teacherLessonService.ReorderLessonsAsync(
            courseId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin),
            request);

        return result.Match(
            lessons => Results.Ok(lessons),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}