import type { AgentTool, TaskDto } from "@taskpilot/agent-shared";
import type { TaskApiClient } from "../client/TaskApiClient.js";

export function listTasksTool(
  client: TaskApiClient,
): AgentTool<Record<string, never>, TaskDto[]> {
  return {
    name: "task.list",
    description: "List tasks from TaskPilot.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    execute() {
      return client.listTasks();
    },
  };
}
