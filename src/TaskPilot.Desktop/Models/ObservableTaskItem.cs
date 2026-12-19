using CommunityToolkit.Mvvm.ComponentModel;

namespace TaskPilot.Desktop.Models;

public partial class ObservableTaskItem : ObservableObject
{
    private string title = string.Empty;
    private string status = "Todo";
    private string priority = "Normal";

    public Guid Id { get; set; }

    public string Title
    {
        get => title;
        set => SetProperty(ref title, value);
    }

    public string Status
    {
        get => status;
        set => SetProperty(ref status, value);
    }

    public string Priority
    {
        get => priority;
        set => SetProperty(ref priority, value);
    }
}
