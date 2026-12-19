using Microsoft.EntityFrameworkCore;
using TaskPilot.Application.Abstractions;
using TaskPilot.Domain.Agents;
using TaskPilot.Infrastructure.Persistence;

namespace TaskPilot.Infrastructure.Repositories;

public sealed class AgentSessionRepository(TaskPilotDbContext db) : IAgentSessionRepository
{
    public async Task<IReadOnlyList<AgentSession>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var sessions = await db.AgentSessions
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        return sessions.OrderByDescending(session => session.UpdatedAt).ToList();
    }

    public async Task<AgentSession?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await db.AgentSessions
            .Include(session => session.Messages.OrderBy(message => message.CreatedAt))
            .FirstOrDefaultAsync(session => session.Id == id, cancellationToken);

    public async Task AddAsync(AgentSession session, CancellationToken cancellationToken = default) =>
        await db.AgentSessions.AddAsync(session, cancellationToken);
}
