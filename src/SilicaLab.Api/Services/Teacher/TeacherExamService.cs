using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Teacher;

public interface ITeacherExamService
{
    Task<ErrorOr<TeacherExamConfigDto>> GetExamConfigAsync(Guid courseId, Guid teacherId, bool isAdmin);
    Task<ErrorOr<TeacherExamConfigDto>> UpsertExamConfigAsync(Guid courseId, Guid teacherId, bool isAdmin, UpsertExamRequest request);
}

public class TeacherExamService(AppDbContext dbContext) : ITeacherExamService
{
    public async Task<ErrorOr<TeacherExamConfigDto>> GetExamConfigAsync(
        Guid courseId,
        Guid teacherId,
        bool isAdmin)
    {
        var course = await dbContext.Courses
            .AsNoTracking()
            .Where(c => c.Id == courseId)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.TeacherId,
                Status = c.Status.ToString(),
                Exam = c.Exam == null
                    ? null
                    : new
                    {
                        c.Exam.Id,
                        c.Exam.PassMarkPercent,
                        c.Exam.TimeLimitMinutes,
                        c.Exam.MaxAttempts,
                        c.Exam.MaxFocusLosses,
                        Questions = c.Exam.Questions
                            .Where(q => !q.IsArchived)
                            .OrderBy(q => q.Order)
                            .Select(q => new TeacherQuestionDto(
                                q.Id,
                                q.Text,
                                q.Order,
                                q.Answers
                                    .Where(a => !a.IsArchived)
                                    .OrderBy(a => a.Order)
                                    .Select(a => new TeacherAnswerDto(
                                        a.Id,
                                        a.Text,
                                        a.IsCorrect,
                                        a.Order))
                                    .ToList()))
                            .ToList()
                    }
            })
            .FirstOrDefaultAsync();

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to access this exam.");

        if (course.Exam is null)
        {
            return new TeacherExamConfigDto(
                ExamId: null,
                CourseId: course.Id,
                CourseTitle: course.Title,
                CourseStatus: course.Status,
                PassMarkPercent: 70,
                TimeLimitMinutes: 30,
                MaxAttempts: 3,
                MaxFocusLosses: 3,
                Questions: []
            );
        }

        return new TeacherExamConfigDto(
            ExamId: course.Exam.Id,
            CourseId: course.Id,
            CourseTitle: course.Title,
            CourseStatus: course.Status,
            PassMarkPercent: course.Exam.PassMarkPercent,
            TimeLimitMinutes: course.Exam.TimeLimitMinutes,
            MaxAttempts: course.Exam.MaxAttempts,
            MaxFocusLosses: course.Exam.MaxFocusLosses,
            Questions: course.Exam.Questions
        );
    }

    public async Task<ErrorOr<TeacherExamConfigDto>> UpsertExamConfigAsync(
        Guid courseId,
        Guid teacherId,
        bool isAdmin,
        UpsertExamRequest request)
    {
        var course = await dbContext.Courses
            .Include(c => c.Exam!)
                .ThenInclude(e => e.Questions)
                    .ThenInclude(q => q.Answers)
            .FirstOrDefaultAsync(c => c.Id == courseId);

        if (course is null)
            return Error.NotFound("Course.NotFound", "Course was not found.");

        if (!isAdmin && course.TeacherId != teacherId)
            return Error.Forbidden("Course.Forbidden", "You do not have permission to modify this exam.");

        if (course.Status == CourseStatus.Suspended && !isAdmin)
            return Error.Validation("Course.Suspended", "Suspended courses cannot be modified.");

        var validationError = ValidateExamRequest(course.Status, request);
        if (validationError.HasValue)
            return validationError.Value;

        if (course.Exam is null)
        {
            course.Exam = new Exam
            {
                Id = Guid.CreateVersion7(),
                CourseId = course.Id
            };
            dbContext.Exams.Add(course.Exam);
        }

        var exam = course.Exam;
        exam.PassMarkPercent = request.PassMarkPercent;
        exam.TimeLimitMinutes = request.TimeLimitMinutes;
        exam.MaxAttempts = request.MaxAttempts;
        exam.MaxFocusLosses = request.MaxFocusLosses;

        var usedQuestionIds = await dbContext.AttemptAnswers
            .AsNoTracking()
            .Where(aa => aa.Attempt.ExamId == exam.Id)
            .Select(aa => aa.QuestionId)
            .Distinct()
            .ToHashSetAsync();

        var usedAnswerIds = await dbContext.AttemptAnswers
            .AsNoTracking()
            .Where(aa => aa.Attempt.ExamId == exam.Id && aa.SelectedAnswerId != null)
            .Select(aa => aa.SelectedAnswerId!.Value)
            .Distinct()
            .ToHashSetAsync();

        var activeQuestionsById = exam.Questions
            .Where(q => !q.IsArchived)
            .ToDictionary(q => q.Id);

        var retainedQuestionIds = new HashSet<Guid>();

        for (var qIndex = 0; qIndex < request.Questions.Count; qIndex++)
        {
            var qReq = request.Questions[qIndex];
            var qOrder = qIndex + 1;

            Question question;
            if (qReq.Id.HasValue && activeQuestionsById.TryGetValue(qReq.Id.Value, out var existingQuestion))
            {
                question = existingQuestion;
                question.Text = qReq.Text.Trim();
                question.Order = qOrder;
                retainedQuestionIds.Add(question.Id);
            }
            else
            {
                question = new Question
                {
                    Id = Guid.CreateVersion7(),
                    ExamId = exam.Id,
                    Text = qReq.Text.Trim(),
                    Order = qOrder,
                    IsArchived = false
                };
                exam.Questions.Add(question);
                dbContext.Questions.Add(question);
            }

            SyncQuestionAnswers(question, qReq.Answers, usedAnswerIds);
        }

        foreach (var staleQuestion in activeQuestionsById.Values.Where(q => !retainedQuestionIds.Contains(q.Id)).ToList())
        {
            if (usedQuestionIds.Contains(staleQuestion.Id))
            {
                staleQuestion.IsArchived = true;
                foreach (var ans in staleQuestion.Answers)
                {
                    ans.IsArchived = true;
                }
            }
            else
            {
                dbContext.Answers.RemoveRange(staleQuestion.Answers);
                dbContext.Questions.Remove(staleQuestion);
            }
        }

        course.UpdatedAt = DateTimeOffset.UtcNow;
        await dbContext.SaveChangesAsync();

        return await GetExamConfigAsync(courseId, teacherId, isAdmin);
    }

    private void SyncQuestionAnswers(
        Question question,
        List<UpsertAnswerRequest> answerRequests,
        HashSet<Guid> usedAnswerIds)
    {
        var activeAnswersById = question.Answers
            .Where(a => !a.IsArchived)
            .ToDictionary(a => a.Id);

        var retainedAnswerIds = new HashSet<Guid>();

        for (var aIndex = 0; aIndex < answerRequests.Count; aIndex++)
        {
            var aReq = answerRequests[aIndex];
            var aOrder = aIndex + 1;

            if (aReq.Id.HasValue && activeAnswersById.TryGetValue(aReq.Id.Value, out var existingAnswer))
            {
                existingAnswer.Text = aReq.Text.Trim();
                existingAnswer.IsCorrect = aReq.IsCorrect;
                existingAnswer.Order = aOrder;
                retainedAnswerIds.Add(existingAnswer.Id);
            }
            else
            {
                var answer = new Answer
                {
                    Id = Guid.CreateVersion7(),
                    QuestionId = question.Id,
                    Text = aReq.Text.Trim(),
                    IsCorrect = aReq.IsCorrect,
                    Order = aOrder,
                    IsArchived = false
                };
                question.Answers.Add(answer);
                dbContext.Answers.Add(answer);
            }
        }

        foreach (var staleAnswer in activeAnswersById.Values.Where(a => !retainedAnswerIds.Contains(a.Id)).ToList())
        {
            if (usedAnswerIds.Contains(staleAnswer.Id))
            {
                staleAnswer.IsArchived = true;
            }
            else
            {
                dbContext.Answers.Remove(staleAnswer);
            }
        }
    }

    private static Error? ValidateExamRequest(CourseStatus courseStatus, UpsertExamRequest request)
    {
        if (courseStatus == CourseStatus.Published && request.Questions.Count == 0)
            return Error.Validation("Exam.MinimumQuestions", "A published course exam must contain at least one question.");

        for (var i = 0; i < request.Questions.Count; i++)
        {
            var q = request.Questions[i];
            if (string.IsNullOrWhiteSpace(q.Text))
                return Error.Validation("Exam.QuestionTextRequired", $"Question #{i + 1} text is required.");

            if (q.Answers.Count < 2)
                return Error.Validation("Exam.MinimumAnswers", $"Question #{i + 1} must have at least 2 answers.");

            if (q.Answers.Any(a => string.IsNullOrWhiteSpace(a.Text)))
                return Error.Validation("Exam.AnswerTextRequired", $"All answers in question #{i + 1} must have text.");

            var correctCount = q.Answers.Count(a => a.IsCorrect);
            if (correctCount != 1)
                return Error.Validation("Exam.SingleCorrectAnswer", $"Question #{i + 1} must have exactly one correct answer.");
        }

        return null;
    }
}