namespace TaskPilot.Application.Contracts;

public interface IAgentService
{
    Task<string> CreateSessionAsync(string? title = null, CancellationToken cancellationToken = default);
}
