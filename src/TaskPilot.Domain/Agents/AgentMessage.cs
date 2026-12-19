using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Agents;

public enum AgentMessageRole
{
    System = 0,
    User = 1,
    Assistant = 2,
    Tool = 3
}

public sealed class AgentMessage : Entity
{
    public Guid SessionId { get; private set; }

    public AgentSession? Session { get; private set; }

    public AgentMessageRole Role { get; private set; }

    public string Content { get; private set; } = string.Empty;

    public string? ToolName { get; private set; }

    private AgentMessage()
    {
    }

    public static AgentMessage Create(
        Guid sessionId,
        AgentMessageRole role,
        string content,
        string? toolName = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(content);

        return new AgentMessage
        {
            SessionId = sessionId,
            Role = role,
            Content = content.Trim(),
            ToolName = string.IsNullOrWhiteSpace(toolName) ? null : toolName.Trim()
        };
    }
}
