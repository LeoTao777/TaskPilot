using TaskPilot.Application.Abstractions;
using TaskPilot.Application.Tasks;
using TaskPilot.Application.Tasks.Commands;
using TaskPilot.Domain.Tasks;

namespace TaskPilot.Application.Tests;

public sealed class TaskServiceTests
{
    [Fact]
    public async Task CreateAsync_AddsTaskAndSavesChanges()
    {
        var repository = new FakeTaskRepository();
        var unitOfWork = new FakeUnitOfWork();
        var service = new TaskService(repository, unitOfWork);

        var result = await service.CreateAsync(new CreateTaskCommand("编写测试", Priority: TaskPriority.High));

        Assert.Equal("编写测试", result.Title);
        Assert.Equal(TaskPriority.High, result.Priority);
        Assert.Single(repository.Tasks);
        Assert.Equal(1, unitOfWork.SaveCount);
    }

    private sealed class FakeTaskRepository : ITaskRepository
    {
        public List<TaskItem> Tasks { get; } = [];

        public Task<IReadOnlyList<TaskItem>> GetAllAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<TaskItem>>(Tasks);

        public Task<TaskItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Tasks.FirstOrDefault(task => task.Id == id));

        public Task AddAsync(TaskItem task, CancellationToken cancellationToken = default)
        {
            Tasks.Add(task);
            return Task.CompletedTask;
        }

        public Task RemoveAsync(TaskItem task, CancellationToken cancellationToken = default)
        {
            Tasks.Remove(task);
            return Task.CompletedTask;
        }
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public int SaveCount { get; private set; }

        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            SaveCount++;
            return Task.FromResult(1);
        }
    }
}
