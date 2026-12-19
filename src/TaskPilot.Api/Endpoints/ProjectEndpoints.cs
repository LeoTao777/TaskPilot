using TaskPilot.Application.Abstractions;

namespace TaskPilot.Api.Endpoints;

public static class ProjectEndpoints
{
    public static IEndpointRouteBuilder MapProjectEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/projects").WithTags("Projects");

        group.MapGet("/", async (IProjectRepository repository, CancellationToken cancellationToken) =>
            Results.Ok(await repository.GetAllAsync(cancellationToken)));

        group.MapGet("/{id:guid}", async (Guid id, IProjectRepository repository, CancellationToken cancellationToken) =>
        {
            var project = await repository.GetByIdAsync(id, cancellationToken);
            return project is null ? Results.NotFound() : Results.Ok(project);
        });

        return endpoints;
    }
}
