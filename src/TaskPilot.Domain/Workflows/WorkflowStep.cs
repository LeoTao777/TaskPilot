using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Workflows;

public sealed class WorkflowStep : Entity
{
    public Guid WorkflowId { get; private set; }

    public Workflow? Workflow { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public string ActionType { get; private set; } = string.Empty;

    public string ConfigurationJson { get; private set; } = "{}";

    public int Order { get; private set; }

    private WorkflowStep()
    {
    }

    public static WorkflowStep Create(Guid workflowId, string name, string actionType, int order, string configurationJson = "{}")
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(actionType);

        return new WorkflowStep
        {
            WorkflowId = workflowId,
            Name = name.Trim(),
            ActionType = actionType.Trim(),
            Order = order,
            ConfigurationJson = string.IsNullOrWhiteSpace(configurationJson) ? "{}" : configurationJson
        };
    }
}
