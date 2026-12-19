using TaskPilot.Application.Abstractions;
using TaskPilot.Application.Contracts;
using TaskPilot.Application.Tasks.Commands;
using TaskPilot.Application.Tasks.Dtos;
using TaskPilot.Domain.Tasks;

namespace TaskPilot.Application.Tasks;

public sealed class TaskService(ITaskRepository tasks, IUnitOfWork unitOfWork) : ITaskService
{
    public async Task<IReadOnlyList<TaskDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var entities = await tasks.GetAllAsync(cancellationToken);
        return entities.Select(TaskDto.FromEntity).ToList();
    }

    public async Task<TaskDto?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await tasks.GetByIdAsync(id, cancellationToken);
        return entity is null ? null : TaskDto.FromEntity(entity);
    }

    public async Task<TaskDto> CreateAsync(CreateTaskCommand command, CancellationToken cancellationToken = default)
    {
        var task = TaskItem.Create(
            command.Title,
            command.Description,
            command.Priority,
            command.DueAt,
            command.ProjectId);

        await tasks.AddAsync(task, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return TaskDto.FromEntity(task);
    }

    public async Task<TaskDto?> CompleteAsync(CompleteTaskCommand command, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetByIdAsync(command.Id, cancellationToken);
        if (task is null)
        {
            return null;
        }

        task.Complete();
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return TaskDto.FromEntity(task);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var task = await tasks.GetByIdAsync(id, cancellationToken);
        if (task is null)
        {
            return false;
        }

        await tasks.RemoveAsync(task, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return true;
    }
}
