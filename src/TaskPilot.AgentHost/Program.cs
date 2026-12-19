using System.Diagnostics;

var entryPoint = ResolveAgentEntryPoint(args);

if (entryPoint is null || !File.Exists(entryPoint))
{
    Console.Error.WriteLine("TaskPilot agent CLI was not found.");
    Console.Error.WriteLine("Build the TypeScript workspace first: pnpm --dir agent install; pnpm --dir agent build");
    Console.Error.WriteLine("Or pass the path explicitly: TaskPilot.AgentHost <path-to-agent-cli/dist/index.js>");
    return 1;
}

var startInfo = new ProcessStartInfo
{
    FileName = Environment.GetEnvironmentVariable("TASKPILOT_NODE") ?? "node",
    UseShellExecute = false
};

startInfo.ArgumentList.Add(entryPoint);

using var process = Process.Start(startInfo)
    ?? throw new InvalidOperationException("Failed to start the TaskPilot agent process.");

await process.WaitForExitAsync();
return process.ExitCode;

static string? ResolveAgentEntryPoint(string[] args)
{
    if (args.Length > 0 && !string.IsNullOrWhiteSpace(args[0]))
    {
        return Path.GetFullPath(args[0]);
    }

    var configured = Environment.GetEnvironmentVariable("TASKPILOT_AGENT_ENTRY");
    if (!string.IsNullOrWhiteSpace(configured))
    {
        return Path.GetFullPath(configured);
    }

    var directory = new DirectoryInfo(AppContext.BaseDirectory);
    while (directory is not null)
    {
        var candidate = Path.Combine(directory.FullName, "agent", "packages", "agent-cli", "dist", "index.js");
        if (File.Exists(candidate))
        {
            return candidate;
        }

        directory = directory.Parent;
    }

    return null;
}
