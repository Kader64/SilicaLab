using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Common;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Services.Admin;
using SilicaLab.Api.Services.Student;
using SilicaLab.Api.Services.Teacher;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Route("api/courses")]
public class CoursesController(
    IStudentCourseService courseService,
    ITeacherCourseService teacherCourseService,
    IAdminCourseService adminCourseService,
    IAdminCategoryService adminCategoryService) : ControllerBase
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

    // Admin - Courses
    [HttpGet("manage")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> GetAdminCourses()
    {
        var result = await adminCourseService.GetCoursesAsync();

        return result.Match(
            courses => Results.Ok(courses),
            errors => errors.ToProblem());
    }

    [HttpPut("{id:guid}/suspend")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> SuspendCourse(Guid id, [FromBody] SuspendCourseRequest request)
    {
        var result = await adminCourseService.SuspendCourseAsync(GetCurrentUserId(), id, request);

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    [HttpPut("{id:guid}/restore")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> RestoreCourse(Guid id)
    {
        var result = await adminCourseService.RestoreCourseAsync(GetCurrentUserId(), id);

        return result.Match(
            course => Results.Ok(course),
            errors => errors.ToProblem());
    }

    // Admin - Categories
    [HttpGet("categories/manage")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> GetAdminCategories()
    {
        var result = await adminCategoryService.GetCategoriesAsync();

        return result.Match(
            categories => Results.Ok(categories),
            errors => errors.ToProblem());
    }

    [HttpPost("categories")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> CreateCategory([FromBody] UpsertCategoryRequest request)
    {
        var result = await adminCategoryService.CreateCategoryAsync(GetCurrentUserId(), request);

        return result.Match(
            category => Results.Created($"/api/courses/categories/{category.Id}", category),
            errors => errors.ToProblem());
    }

    [HttpPut("categories/{id:guid}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> RenameCategory(Guid id, [FromBody] UpsertCategoryRequest request)
    {
        var result = await adminCategoryService.RenameCategoryAsync(GetCurrentUserId(), id, request);

        return result.Match(
            category => Results.Ok(category),
            errors => errors.ToProblem());
    }

    [HttpDelete("categories/{id:guid}")]
    [Authorize(Policy = Policies.AdminOnly)]
    public async Task<IResult> DeleteCategory(Guid id)
    {
        var result = await adminCategoryService.DeleteCategoryAsync(GetCurrentUserId(), id);

        return result.Match(
            _ => Results.NoContent(),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}