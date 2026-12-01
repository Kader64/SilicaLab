using System.ComponentModel.DataAnnotations;
using SilicaLab.Api.Data.Entities;

namespace SilicaLab.Api.Dtos;

public record TeacherCourseSummaryDto(
    Guid Id,
    string Title,
    string Category,
    string Level,
    string Status,
    string? SuspensionReason,
    int Lessons,
    int Students,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? PublishedAt
);

public record CreateCourseRequest(
    [Required, MaxLength(150)] string Title,
    [Required, MaxLength(2000)] string Description,
    [Required] Guid CategoryId,
    [Required] CourseLevel Level,
    [Required] CoverType CoverType,
    [MaxLength(100)] string? CoverGradient,
    [MaxLength(60)] string? CoverIcon,
    [MaxLength(500)] string? ThumbnailUrl
);

public record UpdateCourseRequest(
    [Required, MaxLength(150)] string Title,
    [Required, MaxLength(2000)] string Description,
    [Required] Guid CategoryId,
    [Required] CourseLevel Level,
    [Required] CoverType CoverType,
    [MaxLength(100)] string? CoverGradient,
    [MaxLength(60)] string? CoverIcon,
    [MaxLength(500)] string? ThumbnailUrl
);

public record PublishChecklistItemDto(
    string Label,
    bool Ok
);

public record CoursePublishCheckDto(
    Guid CourseId,
    string Status,
    bool CanPublish,
    List<PublishChecklistItemDto> Checklist
);