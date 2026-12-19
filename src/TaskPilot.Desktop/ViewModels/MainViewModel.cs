using CommunityToolkit.Mvvm.ComponentModel;

namespace TaskPilot.Desktop.ViewModels;

public partial class MainViewModel : ObservableObject
{
    private string statusMessage = "项目骨架已就绪";

    public string StatusMessage
    {
        get => statusMessage;
        set => SetProperty(ref statusMessage, value);
    }

    public TaskListViewModel TaskList { get; } = new();

    public AgentChatViewModel AgentChat { get; } = new();
}
