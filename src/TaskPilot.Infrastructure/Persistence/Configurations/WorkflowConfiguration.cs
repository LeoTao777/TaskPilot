using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskPilot.Domain.Workflows;

namespace TaskPilot.Infrastructure.Persistence.Configurations;

public sealed class WorkflowConfiguration : IEntityTypeConfiguration<Workflow>
{
    public void Configure(EntityTypeBuilder<Workflow> builder)
    {
        builder.ToTable("Workflows");
        builder.HasKey(workflow => workflow.Id);
        builder.Property(workflow => workflow.Name).HasMaxLength(200).IsRequired();
        builder.Property(workflow => workflow.Description).HasMaxLength(2000);
        builder.Property(workflow => workflow.TriggerType).HasConversion<string>().HasMaxLength(32).IsRequired();

        builder.HasMany(workflow => workflow.Steps)
            .WithOne(step => step.Workflow)
            .HasForeignKey(step => step.WorkflowId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class WorkflowStepConfiguration : IEntityTypeConfiguration<WorkflowStep>
{
    public void Configure(EntityTypeBuilder<WorkflowStep> builder)
    {
        builder.ToTable("WorkflowSteps");
        builder.HasKey(step => step.Id);
        builder.Property(step => step.Name).HasMaxLength(200).IsRequired();
        builder.Property(step => step.ActionType).HasMaxLength(200).IsRequired();
        builder.Property(step => step.ConfigurationJson).IsRequired();
        builder.HasIndex(step => step.WorkflowId);
    }
}
