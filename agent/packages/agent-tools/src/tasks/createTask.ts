import type {
  AgentTool,
  CreateTaskInput,
  TaskDto,
} from "@taskpilot/agent-shared";
import type { TaskApiClient } from "../client/TaskApiClient.js";

export function createTaskTool(
  client: TaskApiClient,
): AgentTool<CreateTaskInput, TaskDto> {
  return {
    name: "task.create",
    description: "Create a new task in TaskPilot.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        priority: { type: "string", enum: ["Low", "Normal", "High", "Urgent"] },
        dueAt: { type: "string", format: "date-time" },
        projectId: { type: "string", format: "uuid" },
      },
    },
    execute(input) {
      return client.createTask(input);
    },
  };
}
