using SilicaLab.Api.Data.Entities;

namespace SilicaLab.Api.Dtos;

// Dashboard
public record AdminCountItemDto(string Label, int Value);

public record AdminAuditEntryDto(
    Guid Id,
    string Actor,
    string Action,
    string TargetType,
    Guid TargetId,
    string Target,
    string Details,
    DateTimeOffset CreatedAt);

public record AdminDashboardDto(
    int TotalUsers,
    int ActiveUsers,
    int TotalCourses,
    int PublishedCourses,
    int TotalEnrollments,
    int ValidCertificates,
    IReadOnlyList<AdminCountItemDto> CoursesByStatus,
    IReadOnlyList<AdminCountItemDto> UsersByRole,
    IReadOnlyList<AdminAuditEntryDto> RecentActivity);

// Users
public record AdminUserDto(
    Guid Id,
    string FullName,
    string Email,
    UserRole Role,
    bool IsActive,
    int CoursesCount,
    int EnrollmentsCount,
    int CertificatesCount,
    DateTimeOffset CreatedAt);

public record UpdateUserRoleRequest(UserRole Role);

public record UpdateUserActiveRequest(bool IsActive);

// Courses
public record AdminCourseDto(
    Guid Id,
    string Title,
    string Category,
    string Teacher,
    CourseLevel Level,
    CourseStatus Status,
    string? SuspensionReason,
    int StudentsCount,
    DateTimeOffset CreatedAt);

public record SuspendCourseRequest(string Reason);

// Certificates
public record AdminCertificateDto(
    Guid Id,
    string Code,
    string StudentName,
    string CourseTitle,
    decimal ScorePercent,
    DateTimeOffset IssuedAt,
    bool IsRevoked,
    DateTimeOffset? RevokedAt,
    string? RevocationReason);

public record RevokeCertificateRequest(string Reason);

// Categories
public record AdminCategoryDto(
    Guid Id,
    string Name,
    int CoursesCount);

public record UpsertCategoryRequest(string Name);

// Audit Log Query
public record AdminAuditQueryParams(
    string? Search = null,
    string? Action = null,
    int? Days = null);