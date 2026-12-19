using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskPilot.Domain.Integrations;

namespace TaskPilot.Infrastructure.Persistence.Configurations;

public sealed class IntegrationConfigConfiguration : IEntityTypeConfiguration<IntegrationConfig>
{
    public void Configure(EntityTypeBuilder<IntegrationConfig> builder)
    {
        builder.ToTable("IntegrationConfigs");
        builder.HasKey(config => config.Id);
        builder.Property(config => config.Provider).HasMaxLength(100).IsRequired();
        builder.Property(config => config.DisplayName).HasMaxLength(200).IsRequired();
        builder.Property(config => config.ConfigurationJson).IsRequired();
        builder.HasIndex(config => config.Provider).IsUnique();
    }
}
