using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TaskPilot.Application.Abstractions;
using TaskPilot.Infrastructure.Persistence;
using TaskPilot.Infrastructure.Repositories;

namespace TaskPilot.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<TaskPilotDbContext>(options => options.UseSqlite(connectionString));
        services.AddScoped<ITaskRepository, TaskRepository>();
        services.AddScoped<IProjectRepository, ProjectRepository>();
        services.AddScoped<IAgentSessionRepository, AgentSessionRepository>();
        services.AddScoped<IUnitOfWork>(provider => provider.GetRequiredService<TaskPilotDbContext>());

        return services;
    }
}
