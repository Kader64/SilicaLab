using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SilicaLab.Api.Data;
using SilicaLab.Api.Data.Entities;
using SilicaLab.Api.Dtos;

namespace SilicaLab.Api.Services.Admin;

public interface IAdminCategoryService
{
    Task<ErrorOr<IReadOnlyList<AdminCategoryDto>>> GetCategoriesAsync();
    Task<ErrorOr<AdminCategoryDto>> CreateCategoryAsync(Guid actorUserId, UpsertCategoryRequest request);
    Task<ErrorOr<AdminCategoryDto>> RenameCategoryAsync(Guid actorUserId, Guid categoryId, UpsertCategoryRequest request);
    Task<ErrorOr<Deleted>> DeleteCategoryAsync(Guid actorUserId, Guid categoryId);
}

public class AdminCategoryService(AppDbContext dbContext) : IAdminCategoryService
{
    public async Task<ErrorOr<IReadOnlyList<AdminCategoryDto>>> GetCategoriesAsync()
    {
        var categories = await dbContext.Categories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new AdminCategoryDto(
                c.Id,
                c.Name,
                c.Courses.Count))
            .ToListAsync();

        return categories;
    }

    public async Task<ErrorOr<AdminCategoryDto>> CreateCategoryAsync(
        Guid actorUserId,
        UpsertCategoryRequest request)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            return Error.Validation("Category.NameRequired", "Category name is required.");

        if (name.Length > 60)
            return Error.Validation("Category.NameTooLong", "Category name must be 60 characters or fewer.");

        var exists = await dbContext.Categories
            .AnyAsync(c => string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase));

        if (exists)
            return Error.Conflict("Category.Duplicate", "This category already exists.");

        var category = new Category
        {
            Id = Guid.CreateVersion7(),
            Name = name
        };

        dbContext.Categories.Add(category);

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CategoryCreated,
            TargetType = AuditTargetType.Category,
            TargetId = category.Id,
            Details = AdminAuditHelper.SerializeDetails(
                category.Name,
                $"Created category \"{category.Name}\""),
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();

        return new AdminCategoryDto(category.Id, category.Name, 0);
    }

    public async Task<ErrorOr<AdminCategoryDto>> RenameCategoryAsync(
        Guid actorUserId,
        Guid categoryId,
        UpsertCategoryRequest request)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            return Error.Validation("Category.NameRequired", "Category name is required.");

        if (name.Length > 60)
            return Error.Validation("Category.NameTooLong", "Category name must be 60 characters or fewer.");

        var category = await dbContext.Categories
            .Include(c => c.Courses)
            .FirstOrDefaultAsync(c => c.Id == categoryId);

        if (category is null)
            return Error.NotFound("Category.NotFound", "Category was not found.");

        if (string.Equals(category.Name, name, StringComparison.Ordinal))
            return new AdminCategoryDto(category.Id, category.Name, category.Courses.Count);

        var duplicate = await dbContext.Categories
            .AnyAsync(c => c.Id != categoryId && string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase));

        if (duplicate)
            return Error.Conflict("Category.Duplicate", "This category already exists.");

        var oldName = category.Name;
        category.Name = name;

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CategoryRenamed,
            TargetType = AuditTargetType.Category,
            TargetId = category.Id,
            Details = AdminAuditHelper.SerializeDetails(
                category.Name,
                $"Renamed \"{oldName}\" -> \"{category.Name}\""),
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();

        return new AdminCategoryDto(category.Id, category.Name, category.Courses.Count);
    }

    public async Task<ErrorOr<Deleted>> DeleteCategoryAsync(Guid actorUserId, Guid categoryId)
    {
        var category = await dbContext.Categories
            .FirstOrDefaultAsync(c => c.Id == categoryId);

        if (category is null)
            return Error.NotFound("Category.NotFound", "Category was not found.");

        var inUse = await dbContext.Courses.AnyAsync(c => c.CategoryId == categoryId);
        if (inUse)
        {
            return Error.Validation(
                "Category.InUse",
                "Cannot delete a category that is used by existing courses.");
        }

        var deletedName = category.Name;
        dbContext.Categories.Remove(category);

        dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = actorUserId,
            Action = AuditAction.CategoryDeleted,
            TargetType = AuditTargetType.Category,
            TargetId = categoryId,
            Details = AdminAuditHelper.SerializeDetails(
                deletedName,
                $"Deleted category \"{deletedName}\""),
            CreatedAt = DateTimeOffset.UtcNow
        });

        await dbContext.SaveChangesAsync();

        return Result.Deleted;
    }
}