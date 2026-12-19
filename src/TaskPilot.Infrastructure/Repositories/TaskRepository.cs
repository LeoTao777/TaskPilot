using Microsoft.EntityFrameworkCore;
using TaskPilot.Application.Abstractions;
using TaskPilot.Domain.Tasks;
using TaskPilot.Infrastructure.Persistence;

namespace TaskPilot.Infrastructure.Repositories;

public sealed class TaskRepository(TaskPilotDbContext db) : ITaskRepository
{
    public async Task<IReadOnlyList<TaskItem>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var tasks = await db.Tasks
            .Include(task => task.Tags)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        return tasks.OrderByDescending(task => task.CreatedAt).ToList();
    }

    public async Task<TaskItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await db.Tasks
            .Include(task => task.Tags)
            .FirstOrDefaultAsync(task => task.Id == id, cancellationToken);

    public async Task AddAsync(TaskItem task, CancellationToken cancellationToken = default) =>
        await db.Tasks.AddAsync(task, cancellationToken);

    public Task RemoveAsync(TaskItem task, CancellationToken cancellationToken = default)
    {
        db.Tasks.Remove(task);
        return Task.CompletedTask;
    }
}
