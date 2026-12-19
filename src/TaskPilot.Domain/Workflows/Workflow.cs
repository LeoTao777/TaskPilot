using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Workflows;

public enum WorkflowTriggerType
{
    Manual = 0,
    Scheduled = 1,
    TaskEvent = 2
}

public sealed class Workflow : Entity
{
    public string Name { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public bool IsEnabled { get; private set; } = true;

    public WorkflowTriggerType TriggerType { get; private set; } = WorkflowTriggerType.Manual;

    public ICollection<WorkflowStep> Steps { get; private set; } = new List<WorkflowStep>();

    private Workflow()
    {
    }

    public static Workflow Create(string name, WorkflowTriggerType triggerType = WorkflowTriggerType.Manual, string? description = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        return new Workflow
        {
            Name = name.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            TriggerType = triggerType
        };
    }

    public void SetEnabled(bool isEnabled)
    {
        IsEnabled = isEnabled;
        Touch();
    }
}
