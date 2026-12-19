using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Agents;

public sealed class AgentSession : Entity
{
    public string Title { get; private set; } = "New session";

    public ICollection<AgentMessage> Messages { get; private set; } = new List<AgentMessage>();

    private AgentSession()
    {
    }

    public static AgentSession Create(string? title = null)
    {
        return new AgentSession
        {
            Title = string.IsNullOrWhiteSpace(title) ? "New session" : title.Trim()
        };
    }

    public AgentMessage AddMessage(AgentMessageRole role, string content, string? toolName = null)
    {
        var message = AgentMessage.Create(Id, role, content, toolName);
        Messages.Add(message);
        Touch();
        return message;
    }
}
