using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using TaskPilot.Domain.Tasks;
using TaskStatus = TaskPilot.Domain.Tasks.TaskStatus;
using TaskPilot.Infrastructure.Persistence;

namespace TaskPilot.Infrastructure.Tests;

public sealed class TaskPilotDbContextTests
{
    [Fact]
    public async Task EnsureCreated_AllowsSavingAndReadingTasks()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();

        var options = new DbContextOptionsBuilder<TaskPilotDbContext>()
            .UseSqlite(connection)
            .Options;

        await using var db = new TaskPilotDbContext(options);
        await db.Database.EnsureCreatedAsync();

        db.Tasks.Add(TaskItem.Create("验证 SQLite 骨架", priority: TaskPriority.Normal));
        await db.SaveChangesAsync();

        var loaded = await db.Tasks.SingleAsync();

        Assert.Equal("验证 SQLite 骨架", loaded.Title);
        Assert.Equal(TaskStatus.Todo, loaded.Status);
    }
}
