using Microsoft.EntityFrameworkCore;
using TaskPilot.Application.Abstractions;
using TaskPilot.Domain.Agents;
using TaskPilot.Domain.Integrations;
using TaskPilot.Domain.Projects;
using TaskPilot.Domain.Tasks;
using TaskPilot.Domain.Workflows;

namespace TaskPilot.Infrastructure.Persistence;

public sealed class TaskPilotDbContext(DbContextOptions<TaskPilotDbContext> options) : DbContext(options), IUnitOfWork
{
    public DbSet<TaskItem> Tasks => Set<TaskItem>();

    public DbSet<Project> Projects => Set<Project>();

    public DbSet<TaskTag> Tags => Set<TaskTag>();

    public DbSet<AgentSession> AgentSessions => Set<AgentSession>();

    public DbSet<AgentMessage> AgentMessages => Set<AgentMessage>();

    public DbSet<AgentAction> AgentActions => Set<AgentAction>();

    public DbSet<Workflow> Workflows => Set<Workflow>();

    public DbSet<WorkflowStep> WorkflowSteps => Set<WorkflowStep>();

    public DbSet<IntegrationConfig> IntegrationConfigs => Set<IntegrationConfig>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(TaskPilotDbContext).Assembly);
    }
}
