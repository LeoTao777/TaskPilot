namespace TaskPilot.Domain.Common;

/// <summary>
/// Marker contract for domain events that may later be published to workflows or the agent.
/// </summary>
public interface IDomainEvent
{
    DateTimeOffset OccurredAt { get; }
}
