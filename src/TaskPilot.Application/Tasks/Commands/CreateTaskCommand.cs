using TaskPilot.Domain.Tasks;

namespace TaskPilot.Application.Tasks.Commands;

public sealed record CreateTaskCommand(
    string Title,
    string? Description = null,
    TaskPriority Priority = TaskPriority.Normal,
    DateTimeOffset? DueAt = null,
    Guid? ProjectId = null);
