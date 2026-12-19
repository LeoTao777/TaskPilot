using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskPilot.Domain.Agents;

namespace TaskPilot.Infrastructure.Persistence.Configurations;

public sealed class AgentSessionConfiguration : IEntityTypeConfiguration<AgentSession>
{
    public void Configure(EntityTypeBuilder<AgentSession> builder)
    {
        builder.ToTable("AgentSessions");
        builder.HasKey(session => session.Id);
        builder.Property(session => session.Title).HasMaxLength(200).IsRequired();

        builder.HasMany(session => session.Messages)
            .WithOne(message => message.Session)
            .HasForeignKey(message => message.SessionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AgentMessageConfiguration : IEntityTypeConfiguration<AgentMessage>
{
    public void Configure(EntityTypeBuilder<AgentMessage> builder)
    {
        builder.ToTable("AgentMessages");
        builder.HasKey(message => message.Id);
        builder.Property(message => message.Role).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(message => message.Content).IsRequired();
        builder.Property(message => message.ToolName).HasMaxLength(200);
        builder.HasIndex(message => message.SessionId);
    }
}

public sealed class AgentActionConfiguration : IEntityTypeConfiguration<AgentAction>
{
    public void Configure(EntityTypeBuilder<AgentAction> builder)
    {
        builder.ToTable("AgentActions");
        builder.HasKey(action => action.Id);
        builder.Property(action => action.ToolName).HasMaxLength(200).IsRequired();
        builder.Property(action => action.InputJson).IsRequired();
        builder.HasIndex(action => action.SessionId);
    }
}
