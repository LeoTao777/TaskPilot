using TaskPilot.Application.Tasks.Commands;
using TaskPilot.Application.Tasks.Dtos;

namespace TaskPilot.Application.Contracts;

public interface ITaskService
{
    Task<IReadOnlyList<TaskDto>> GetAllAsync(CancellationToken cancellationToken = default);

    Task<TaskDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<TaskDto> CreateAsync(CreateTaskCommand command, CancellationToken cancellationToken = default);

    Task<TaskDto?> CompleteAsync(CompleteTaskCommand command, CancellationToken cancellationToken = default);

    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}
