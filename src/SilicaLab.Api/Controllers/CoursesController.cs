using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Dtos;
using System.Security.Claims;
using SilicaLab.Api.Common;
using Microsoft.AspNetCore.Authorization;
using SilicaLab.Api.Services.Teacher;
using SilicaLab.Api.Services.Student;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Route("api/courses")]
public class CoursesController(IStudentCourseService courseService, ITeacherCourseService teacherCourseService) : ControllerBase
{
    // Student
    [HttpGet]
    public async Task<IResult> GetCourses([FromQuery] CourseQueryParams query)
    {
        var result = await courseService.GetPublishedCoursesAsync(query);

        return result.Match(
            courses => Results.Ok(courses),
            errors => errors.ToProblem());
    }

    [HttpGet("categories")]
    public async Task<IResult> GetCategories()
    {
        var result = await courseService.GetCategoriesAsync();

        return result.Match(
            categories => Results.Ok(categories),
            errors => errors.ToProblem());
    }

    [HttpGet("{id:guid}")]
    public async Task<IResult> GetCourseById(Guid id)
    {
        var result = await courseService.GetCourseByIdAsync(
            id,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin));

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    // Teacher
    [HttpGet("/api/teach/courses")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> GetTeacherCourses()
    {
        var result = await teacherCourseService.GetMyCoursesAsync(GetCurrentUserId());

        return result.Match(
            courses => Results.Ok(courses),
            errors => errors.ToProblem());
    }

    [HttpPost]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> CreateCourse([FromBody] CreateCourseRequest request)
    {
        var result = await teacherCourseService.CreateCourseAsync(GetCurrentUserId(), request);

        return result.Match(
            course => Results.Created($"/api/courses/{course.Id}", course),
            errors => errors.ToProblem());
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> UpdateCourse(Guid id, [FromBody] UpdateCourseRequest request)
    {
        var result = await teacherCourseService.UpdateCourseAsync(id, GetCurrentUserId(), request);

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    [HttpGet("{id:guid}/publish-check")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> GetPublishCheck(Guid id)
    {
        var result = await teacherCourseService.GetPublishCheckAsync(id, GetCurrentUserId());

        return result.Match(
            check => Results.Ok(check),
            errors => errors.ToProblem());
    }

    [HttpPost("{id:guid}/publish")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> PublishCourse(Guid id)
    {
        var result = await teacherCourseService.PublishCourseAsync(id, GetCurrentUserId());

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    [HttpPost("{id:guid}/unpublish")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<IResult> UnpublishCourse(Guid id)
    {
        var result = await teacherCourseService.UnpublishCourseAsync(id, GetCurrentUserId());

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}