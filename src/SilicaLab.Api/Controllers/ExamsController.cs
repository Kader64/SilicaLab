using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SilicaLab.Api.Common;
using SilicaLab.Api.Dtos;
using SilicaLab.Api.Extensions;
using SilicaLab.Api.Services.Teacher;
using SilicaLab.Api.Services.Student;

namespace SilicaLab.Api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class ExamsController(
    IStudentExamService studentExamService,
    ITeacherExamService teacherExamService) : ControllerBase
{
    // Student
    [HttpGet("courses/{courseId:guid}/exam")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> GetExamOverview(Guid courseId)
    {
        var result = await studentExamService.GetCourseExamOverviewAsync(courseId, GetCurrentUserId());

        return result.Match(
            overview => Results.Ok(overview),
            errors => errors.ToProblem());
    }

    [HttpPost("courses/{courseId:guid}/exam/attempts")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> StartOrResumeAttempt(Guid courseId)
    {
        var result = await studentExamService.StartOrResumeAttemptAsync(courseId, GetCurrentUserId());

        return result.Match(
            attempt => Results.Ok(attempt),
            errors => errors.ToProblem());
    }

    [HttpGet("exam-attempts/{attemptId:guid}")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> GetAttemptState(Guid attemptId)
    {
        var result = await studentExamService.GetAttemptStateAsync(attemptId, GetCurrentUserId());

        return result.Match(
            attempt => Results.Ok(attempt),
            errors => errors.ToProblem());
    }

    [HttpPut("exam-attempts/{attemptId:guid}/answers")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> SaveAnswer(
        Guid attemptId,
        [FromBody] SaveAttemptAnswerRequest request)
    {
        var result = await studentExamService.SaveAnswerAsync(attemptId, GetCurrentUserId(), request);

        return result.Match(
            _ => Results.NoContent(),
            errors => errors.ToProblem());
    }

    [HttpPost("exam-attempts/{attemptId:guid}/focus-loss")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> RecordFocusLoss(Guid attemptId)
    {
        var result = await studentExamService.RecordFocusLossAsync(attemptId, GetCurrentUserId());

        return result.Match(
            response => Results.Ok(response),
            errors => errors.ToProblem());
    }

    [HttpPost("exam-attempts/{attemptId:guid}/abandon")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> AbandonAttempt(Guid attemptId)
    {
        var result = await studentExamService.AbandonAttemptAsync(attemptId, GetCurrentUserId());

        return result.Match(
            summary => Results.Ok(summary),
            errors => errors.ToProblem());
    }

    [HttpPost("exam-attempts/{attemptId:guid}/submit")]
    [Authorize(Policy = Policies.CanLearn)]
    public async Task<IResult> SubmitAttempt(Guid attemptId)
    {
        var result = await studentExamService.SubmitAttemptAsync(attemptId, GetCurrentUserId());

        return result.Match(
            summary => Results.Ok(summary),
            errors => errors.ToProblem());
    }

    // Teacher
    [HttpGet("courses/{courseId:guid}/exam/manage")]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> GetExamConfig(Guid courseId)
    {
        var result = await teacherExamService.GetExamConfigAsync(
            courseId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin));

        return result.Match(
            exam => Results.Ok(exam),
            errors => errors.ToProblem());
    }

    [HttpPut("courses/{courseId:guid}/exam")]
    [Authorize(Policy = Policies.CanTeach)]
    public async Task<IResult> UpsertExamConfig(Guid courseId, [FromBody] UpsertExamRequest request)
    {
        var result = await teacherExamService.UpsertExamConfigAsync(
            courseId,
            GetCurrentUserId(),
            User.IsInRole(Roles.Admin),
            request);

        return result.Match(
            exam => Results.Ok(exam),
            errors => errors.ToProblem());
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.Parse(sub!);
    }
}