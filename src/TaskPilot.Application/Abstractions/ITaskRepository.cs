using TaskPilot.Domain.Tasks;

namespace TaskPilot.Application.Abstractions;

public interface ITaskRepository
{
    Task<IReadOnlyList<TaskItem>> GetAllAsync(CancellationToken cancellationToken = default);

    Task<TaskItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task AddAsync(TaskItem task, CancellationToken cancellationToken = default);

    Task RemoveAsync(TaskItem task, CancellationToken cancellationToken = default);
}
