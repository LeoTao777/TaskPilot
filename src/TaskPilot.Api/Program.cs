using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using TaskPilot.Api.Endpoints;
using TaskPilot.Application.Contracts;
using TaskPilot.Application.Tasks;
using TaskPilot.Infrastructure;
using TaskPilot.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("TaskPilot")
    ?? "Data Source=taskpilot.db";

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<TaskPilotDbContext>();
    db.Database.EnsureCreated();
}

app.MapGet("/api/health", () => Results.Ok(new
{
    service = "TaskPilot.Api",
    status = "ok",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapTaskEndpoints();
app.MapProjectEndpoints();

app.Run();

public partial class Program;
