using TaskPilot.Domain.Common;
using TaskPilot.Domain.Projects;

namespace TaskPilot.Domain.Tasks;

public sealed class TaskItem : Entity
{
    public string Title { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public TaskStatus Status { get; private set; } = TaskStatus.Todo;

    public TaskPriority Priority { get; private set; } = TaskPriority.Normal;

    public DateTimeOffset? DueAt { get; private set; }

    public Guid? ProjectId { get; private set; }

    public Project? Project { get; private set; }

    public ICollection<TaskTag> Tags { get; private set; } = new List<TaskTag>();

    private TaskItem()
    {
    }

    public static TaskItem Create(
        string title,
        string? description = null,
        TaskPriority priority = TaskPriority.Normal,
        DateTimeOffset? dueAt = null,
        Guid? projectId = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);

        return new TaskItem
        {
            Title = title.Trim(),
            Description = Normalize(description),
            Priority = priority,
            DueAt = dueAt,
            ProjectId = projectId
        };
    }

    public void Update(
        string? title = null,
        string? description = null,
        TaskPriority? priority = null,
        DateTimeOffset? dueAt = null,
        TaskStatus? status = null,
        Guid? projectId = null)
    {
        if (title is not null)
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(title);
            Title = title.Trim();
        }

        if (description is not null)
        {
            Description = Normalize(description);
        }

        if (priority is not null)
        {
            Priority = priority.Value;
        }

        if (dueAt is not null)
        {
            DueAt = dueAt;
        }

        if (status is not null)
        {
            Status = status.Value;
        }

        if (projectId is not null)
        {
            ProjectId = projectId;
        }

        Touch();
    }

    public void Complete()
    {
        Status = TaskStatus.Done;
        Touch();
    }

    public void Reopen()
    {
        Status = TaskStatus.Todo;
        Touch();
    }

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
