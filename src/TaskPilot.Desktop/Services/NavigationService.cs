namespace TaskPilot.Desktop.Services;

public sealed class NavigationService
{
    public string CurrentView { get; private set; } = "Tasks";

    public event EventHandler<string>? ViewChanged;

    public void NavigateTo(string viewName)
    {
        if (string.IsNullOrWhiteSpace(viewName) || CurrentView == viewName)
        {
            return;
        }

        CurrentView = viewName;
        ViewChanged?.Invoke(this, viewName);
    }
}
