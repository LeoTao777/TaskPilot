using TaskPilot.Domain.Tasks;
using TaskStatus = TaskPilot.Domain.Tasks.TaskStatus;

namespace TaskPilot.Domain.Tests;

public sealed class TaskItemTests
{
    [Fact]
    public void Create_TrimsTitle_And_SetsDefaults()
    {
        var task = TaskItem.Create("  整理需求文档  ");

        Assert.Equal("整理需求文档", task.Title);
        Assert.Equal(TaskStatus.Todo, task.Status);
        Assert.Equal(TaskPriority.Normal, task.Priority);
        Assert.NotEqual(Guid.Empty, task.Id);
    }

    [Fact]
    public void Complete_SetsStatusToDone()
    {
        var task = TaskItem.Create("发布版本", priority: TaskPriority.High);

        task.Complete();

        Assert.Equal(TaskStatus.Done, task.Status);
        Assert.True(task.UpdatedAt >= task.CreatedAt);
    }

    [Fact]
    public void Create_WithBlankTitle_Throws()
    {
        Assert.Throws<ArgumentException>(() => TaskItem.Create("   "));
    }
}
