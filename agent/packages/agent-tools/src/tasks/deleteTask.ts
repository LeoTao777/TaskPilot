import type { AgentTool } from "@taskpilot/agent-shared";
import type { TaskApiClient } from "../client/TaskApiClient.js";

export interface DeleteTaskToolInput {
  taskId: string;
}

export function deleteTaskTool(
  client: TaskApiClient,
): AgentTool<DeleteTaskToolInput, { deleted: boolean }> {
  return {
    name: "task.delete",
    description: "Delete a task from TaskPilot.",
    inputSchema: {
      type: "object",
      required: ["taskId"],
      properties: {
        taskId: { type: "string", format: "uuid" },
      },
    },
    async execute(input) {
      if (!input?.taskId) {
        throw new Error("taskId is required");
      }

      await client.deleteTask(input.taskId);
      return { deleted: true };
    },
  };
}
