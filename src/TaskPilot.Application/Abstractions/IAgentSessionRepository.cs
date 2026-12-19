using TaskPilot.Domain.Agents;

namespace TaskPilot.Application.Abstractions;

public interface IAgentSessionRepository
{
    Task<IReadOnlyList<AgentSession>> GetAllAsync(CancellationToken cancellationToken = default);

    Task<AgentSession?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task AddAsync(AgentSession session, CancellationToken cancellationToken = default);
}
