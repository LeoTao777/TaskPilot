using TaskPilot.Application.Abstractions;
using TaskPilot.Domain.Tasks;
using TaskStatus = TaskPilot.Domain.Tasks.TaskStatus;

namespace TaskPilot.Application.Tasks.Dtos;

public sealed record TaskDto(
    Guid Id,
    string Title,
    string? Description,
    TaskStatus Status,
    TaskPriority Priority,
    DateTimeOffset? DueAt,
    Guid? ProjectId,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt)
{
    public static TaskDto FromEntity(TaskItem task) =>
        new(
            task.Id,
            task.Title,
            task.Description,
            task.Status,
            task.Priority,
            task.DueAt,
            task.ProjectId,
            task.CreatedAt,
            task.UpdatedAt);
}
