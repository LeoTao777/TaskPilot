using TaskPilot.Domain.Common;

namespace TaskPilot.Domain.Integrations;

public sealed class IntegrationConfig : Entity
{
    public string Provider { get; private set; } = string.Empty;

    public string DisplayName { get; private set; } = string.Empty;

    public bool IsEnabled { get; private set; }

    public string ConfigurationJson { get; private set; } = "{}";

    private IntegrationConfig()
    {
    }

    public static IntegrationConfig Create(string provider, string displayName, string configurationJson = "{}")
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(provider);
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);

        return new IntegrationConfig
        {
            Provider = provider.Trim(),
            DisplayName = displayName.Trim(),
            ConfigurationJson = string.IsNullOrWhiteSpace(configurationJson) ? "{}" : configurationJson
        };
    }

    public void SetEnabled(bool isEnabled)
    {
        IsEnabled = isEnabled;
        Touch();
    }
}
