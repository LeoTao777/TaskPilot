using System.Windows;
using TaskPilot.Desktop.ViewModels;

namespace TaskPilot.Desktop;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        DataContext = new MainViewModel();
    }
}
