using TaskPilot.Domain.Common;
using TaskPilot.Domain.Tasks;

namespace TaskPilot.Domain.Projects;

public sealed class Project : Entity
{
    public string Name { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public ICollection<TaskItem> Tasks { get; private set; } = new List<TaskItem>();

    private Project()
    {
    }

    public static Project Create(string name, string? description = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        return new Project
        {
            Name = name.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim()
        };
    }

    public void Rename(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name.Trim();
        Touch();
    }
}
