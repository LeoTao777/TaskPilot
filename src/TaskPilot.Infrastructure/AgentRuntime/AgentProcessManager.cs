using System.Diagnostics;

namespace TaskPilot.Infrastructure.AgentRuntime;

/// <summary>
/// Starts and stops the TypeScript agent process on behalf of the desktop or host application.
/// </summary>
public sealed class AgentProcessManager(AgentProcessOptions options) : IAsyncDisposable
{
    private Process? process;

    public bool IsRunning => process is { HasExited: false };

    public Task StartAsync(CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (IsRunning)
        {
            return Task.CompletedTask;
        }

        if (string.IsNullOrWhiteSpace(options.EntryPoint))
        {
            throw new InvalidOperationException("Agent entry point is not configured.");
        }

        var startInfo = new ProcessStartInfo
        {
            FileName = options.NodeExecutable,
            WorkingDirectory = string.IsNullOrWhiteSpace(options.WorkingDirectory)
                ? Environment.CurrentDirectory
                : options.WorkingDirectory,
            UseShellExecute = false,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true
        };

        startInfo.ArgumentList.Add(options.EntryPoint);
        startInfo.Environment["TASKPILOT_API_URL"] = options.ApiBaseUrl;

        process = Process.Start(startInfo)
            ?? throw new InvalidOperationException("Failed to start the agent process.");

        return Task.CompletedTask;
    }

    public async Task StopAsync(CancellationToken cancellationToken = default)
    {
        if (process is null || process.HasExited)
        {
            return;
        }

        process.Kill(entireProcessTree: true);
        await process.WaitForExitAsync(cancellationToken);
    }

    public async ValueTask DisposeAsync()
    {
        await StopAsync();
        process?.Dispose();
        process = null;
    }
}
