import type { AgentTool, TaskDto } from "@taskpilot/agent-shared";
import type { TaskApiClient } from "../client/TaskApiClient.js";

export interface CompleteTaskToolInput {
  taskId: string;
}

export function completeTaskTool(
  client: TaskApiClient,
): AgentTool<CompleteTaskToolInput, TaskDto> {
  return {
    name: "task.complete",
    description: "Mark a task as completed in TaskPilot.",
    inputSchema: {
      type: "object",
      required: ["taskId"],
      properties: {
        taskId: { type: "string", format: "uuid" },
      },
    },
    execute(input) {
      if (!input?.taskId) {
        throw new Error("taskId is required");
      }

      return client.completeTask(input.taskId);
    },
  };
}
