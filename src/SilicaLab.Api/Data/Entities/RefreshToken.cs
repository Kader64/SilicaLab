namespace SilicaLab.Api.Data.Entities;

public class RefreshToken
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid UserId { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public string? RevokedReason { get; set; }

    // Rotation chain & FamilyId
    public Guid FamilyId { get; set; } = Guid.CreateVersion7();
    public Guid? ReplacedByTokenId { get; set; }

    // Navigation properties
    public AppUser User { get; set; } = null!;
    public RefreshToken? ReplacedByToken { get; set; }
}