namespace TaskPilot.Infrastructure.AgentRuntime;

public sealed record AgentRpcResponse<T>(T? Result, string? Error)
{
    public bool IsSuccess => Error is null;
}

public interface IAgentProtocolClient
{
    Task<AgentRpcResponse<T>> SendAsync<T>(
        string method,
        object? parameters = null,
        CancellationToken cancellationToken = default);
}
