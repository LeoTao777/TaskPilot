using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Agents;

public sealed class AgentAction : Entity
{
    public Guid SessionId { get; private set; }

    public string ToolName { get; private set; } = string.Empty;

    public string InputJson { get; private set; } = "{}";

    public string? OutputJson { get; private set; }

    public bool Succeeded { get; private set; }

    private AgentAction()
    {
    }

    public static AgentAction Create(Guid sessionId, string toolName, string inputJson)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(toolName);

        return new AgentAction
        {
            SessionId = sessionId,
            ToolName = toolName.Trim(),
            InputJson = string.IsNullOrWhiteSpace(inputJson) ? "{}" : inputJson
        };
    }

    public void Complete(string outputJson)
    {
        OutputJson = outputJson;
        Succeeded = true;
        Touch();
    }

    public void Fail(string outputJson)
    {
        OutputJson = outputJson;
        Succeeded = false;
        Touch();
    }
}
