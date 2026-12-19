using Microsoft.EntityFrameworkCore;
using TaskPilot.Application.Abstractions;
using TaskPilot.Domain.Projects;
using TaskPilot.Infrastructure.Persistence;

namespace TaskPilot.Infrastructure.Repositories;

public sealed class ProjectRepository(TaskPilotDbContext db) : IProjectRepository
{
    public async Task<IReadOnlyList<Project>> GetAllAsync(CancellationToken cancellationToken = default) =>
        await db.Projects
            .AsNoTracking()
            .OrderBy(project => project.Name)
            .ToListAsync(cancellationToken);

    public async Task<Project?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await db.Projects.FirstOrDefaultAsync(project => project.Id == id, cancellationToken);

    public async Task AddAsync(Project project, CancellationToken cancellationToken = default) =>
        await db.Projects.AddAsync(project, cancellationToken);

    public Task RemoveAsync(Project project, CancellationToken cancellationToken = default)
    {
        db.Projects.Remove(project);
        return Task.CompletedTask;
    }
}
