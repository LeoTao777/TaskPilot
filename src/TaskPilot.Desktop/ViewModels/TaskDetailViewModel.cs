using CommunityToolkit.Mvvm.ComponentModel;

namespace TaskPilot.Desktop.ViewModels;

public partial class TaskDetailViewModel : ObservableObject
{
    private string title = string.Empty;

    public string Title
    {
        get => title;
        set => SetProperty(ref title, value);
    }
}
