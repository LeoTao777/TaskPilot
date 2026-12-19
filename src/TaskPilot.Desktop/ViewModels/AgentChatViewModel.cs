using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;

namespace TaskPilot.Desktop.ViewModels;

public partial class AgentChatViewModel : ObservableObject
{
    private string messageInput = string.Empty;

    public ObservableCollection<string> Messages { get; } = [];

    public string MessageInput
    {
        get => messageInput;
        set => SetProperty(ref messageInput, value);
    }
}
