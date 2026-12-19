using TaskPilot.Application.Contracts;
using TaskPilot.Application.Tasks.Commands;

namespace TaskPilot.Api.Endpoints;

public static class TaskEndpoints
{
    public static IEndpointRouteBuilder MapTaskEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/tasks").WithTags("Tasks");

        group.MapGet("/", GetAllAsync);
        group.MapGet("/{id:guid}", GetByIdAsync);
        group.MapPost("/", CreateAsync);
        group.MapPost("/{id:guid}/complete", CompleteAsync);
        group.MapDelete("/{id:guid}", DeleteAsync);

        return endpoints;
    }

    private static async Task<IResult> GetAllAsync(ITaskService taskService, CancellationToken cancellationToken) =>
        Results.Ok(await taskService.GetAllAsync(cancellationToken));

    private static async Task<IResult> GetByIdAsync(Guid id, ITaskService taskService, CancellationToken cancellationToken)
    {
        var task = await taskService.GetByIdAsync(id, cancellationToken);
        return task is null ? Results.NotFound() : Results.Ok(task);
    }

    private static async Task<IResult> CreateAsync(
        CreateTaskCommand command,
        ITaskService taskService,
        CancellationToken cancellationToken)
    {
        var task = await taskService.CreateAsync(command, cancellationToken);
        return Results.Created($"/api/tasks/{task.Id}", task);
    }

    private static async Task<IResult> CompleteAsync(
        Guid id,
        ITaskService taskService,
        CancellationToken cancellationToken)
    {
        var task = await taskService.CompleteAsync(new CompleteTaskCommand(id), cancellationToken);
        return task is null ? Results.NotFound() : Results.Ok(task);
    }

    private static async Task<IResult> DeleteAsync(
        Guid id,
        ITaskService taskService,
        CancellationToken cancellationToken) =>
        await taskService.DeleteAsync(id, cancellationToken)
            ? Results.NoContent()
            : Results.NotFound();
}
