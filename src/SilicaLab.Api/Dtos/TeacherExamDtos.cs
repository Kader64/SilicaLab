using System.ComponentModel.DataAnnotations;

namespace SilicaLab.Api.Dtos;

public record TeacherAnswerDto(
    Guid Id,
    string Text,
    bool IsCorrect,
    int Order
);

public record TeacherQuestionDto(
    Guid Id,
    string Text,
    int Order,
    List<TeacherAnswerDto> Answers
);

public record TeacherExamConfigDto(
    Guid? ExamId,
    Guid CourseId,
    string CourseTitle,
    string CourseStatus,
    int PassMarkPercent,
    int? TimeLimitMinutes,
    int? MaxAttempts,
    int MaxFocusLosses,
    List<TeacherQuestionDto> Questions
);

public record UpsertAnswerRequest(
    Guid? Id,
    [Required, MaxLength(500)] string Text,
    bool IsCorrect
);

public record UpsertQuestionRequest(
    Guid? Id,
    [Required, MaxLength(1000)] string Text,
    [Required, MinLength(2), MaxLength(8)] List<UpsertAnswerRequest> Answers
);

public record UpsertExamRequest(
    [Range(1, 100)] int PassMarkPercent,
    [Range(1, 300)] int? TimeLimitMinutes,
    [Range(1, 50)] int? MaxAttempts,
    [Range(0, 20)] int MaxFocusLosses,
    [Required] List<UpsertQuestionRequest> Questions
);