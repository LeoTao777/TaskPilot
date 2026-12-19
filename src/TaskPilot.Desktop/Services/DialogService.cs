namespace TaskPilot.Desktop.Services;

public interface IDialogService
{
    bool Confirm(string title, string message);
}

public sealed class DialogService : IDialogService
{
    public bool Confirm(string title, string message)
    {
        // Placeholder for WPF dialog integration in a later iteration.
        return false;
    }
}
