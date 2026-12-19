using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Tasks;

public sealed class TaskTag : Entity
{
    public string Name { get; private set; } = string.Empty;

    public string? Color { get; private set; }

    private TaskTag()
    {
    }

    public static TaskTag Create(string name, string? color = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        return new TaskTag
        {
            Name = name.Trim(),
            Color = string.IsNullOrWhiteSpace(color) ? null : color.Trim()
        };
    }
}
