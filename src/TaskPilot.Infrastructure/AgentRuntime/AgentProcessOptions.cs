namespace TaskPilot.Infrastructure.AgentRuntime;

public sealed class AgentProcessOptions
{
    public string NodeExecutable { get; set; } = "node";

    public string EntryPoint { get; set; } = string.Empty;

    public string ApiBaseUrl { get; set; } = "http://localhost:5261";

    public string WorkingDirectory { get; set; } = string.Empty;
}
