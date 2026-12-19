import type { AgentTool } from "@taskpilot/agent-shared";
import type { TaskApiClient } from "../client/TaskApiClient.js";
import { completeTaskTool } from "./completeTask.js";
import { createTaskTool } from "./createTask.js";
import { deleteTaskTool } from "./deleteTask.js";
import { listTasksTool } from "./listTasks.js";

export function createTaskTools(
  client: TaskApiClient,
): AgentTool<unknown, unknown>[] {
  return [
    createTaskTool(client) as AgentTool<unknown, unknown>,
    listTasksTool(client) as AgentTool<unknown, unknown>,
    completeTaskTool(client) as AgentTool<unknown, unknown>,
    deleteTaskTool(client) as AgentTool<unknown, unknown>,
  ];
}
