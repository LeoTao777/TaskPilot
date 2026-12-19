using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using TaskPilot.Desktop.Models;

namespace TaskPilot.Desktop.ViewModels;

public partial class TaskListViewModel : ObservableObject
{
    private ObservableTaskItem? selectedTask;

    public ObservableCollection<ObservableTaskItem> Tasks { get; } = [];

    public ObservableTaskItem? SelectedTask
    {
        get => selectedTask;
        set => SetProperty(ref selectedTask, value);
    }
}
