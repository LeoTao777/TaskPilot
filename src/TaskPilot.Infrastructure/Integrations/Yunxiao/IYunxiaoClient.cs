namespace TaskPilot.Infrastructure.Integrations.Yunxiao;

/// <summary>
/// Placeholder boundary for Alibaba Cloud DevOps (Yunxiao) integration.
/// </summary>
public interface IYunxiaoClient
{
    Task<bool> PingAsync(CancellationToken cancellationToken = default);
}
