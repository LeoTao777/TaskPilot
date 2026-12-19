using TaskPilot.Desktop.Models;

namespace TaskPilot.Desktop.Services;

public sealed class TaskPresentationService
{
    public ObservableTaskItem ToObservable(TaskPilot.Application.Tasks.Dtos.TaskDto task) =>
        new()
        {
            Id = task.Id,
            Title = task.Title,
            Status = task.Status.ToString(),
            Priority = task.Priority.ToString()
        };
}
