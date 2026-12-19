import { createInterface } from "node:readline";
import {
  AgentRuntime,
  JsonRpcDispatcher,
  ToolRegistry,
} from "@taskpilot/agent-core";
import type {
  CreateTaskInput,
  JsonRpcRequest,
  TaskDto,
} from "@taskpilot/agent-shared";
import { createTaskTools, TaskApiClient } from "@taskpilot/agent-tools";

interface TaskIdParams {
  taskId: string;
}

const apiUrl = process.env.TASKPILOT_API_URL ?? "http://localhost:5261";
const client = new TaskApiClient({ baseUrl: apiUrl });

const registry = new ToolRegistry();
for (const tool of createTaskTools(client)) {
  registry.register(tool);
}

const runtime = new AgentRuntime(registry);
const dispatcher = new JsonRpcDispatcher();

dispatcher.register("agent.ping", () => ({
  ok: true,
  timestamp: new Date().toISOString(),
}));

dispatcher.register("agent.tools.list", () =>
  runtime.listTools().map((tool) => ({
    name: tool.name,
    description: tool.description,
  })),
);

dispatcher.register("task.list", () =>
  runtime.invokeTool<TaskDto[]>("task.list", {}),
);

dispatcher.register<CreateTaskInput, TaskDto>("task.create", (params) => {
  if (!params) {
    throw new Error("task.create requires params");
  }

  return runtime.invokeTool<TaskDto>("task.create", params);
});

dispatcher.register<TaskIdParams, TaskDto>("task.complete", (params) => {
  if (!params?.taskId) {
    throw new Error("task.complete requires taskId");
  }

  return runtime.invokeTool<TaskDto>("task.complete", params);
});

dispatcher.register<TaskIdParams, { deleted: boolean }>(
  "task.delete",
  (params) => {
    if (!params?.taskId) {
      throw new Error("task.delete requires taskId");
    }

    return runtime.invokeTool<{ deleted: boolean }>("task.delete", params);
  },
);

const input = createInterface({
  input: process.stdin,
  crlfDelay: 100,
});

let requestQueue = Promise.resolve();

input.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) {
    return;
  }

  requestQueue = requestQueue.then(() => handleLine(trimmed));
});

async function handleLine(trimmed: string): Promise<void> {
  let request: JsonRpcRequest<unknown>;
  try {
    request = JSON.parse(trimmed) as JsonRpcRequest<unknown>;
  } catch {
    writeResponse({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32700,
        message: "Parse error",
      },
    });
    return;
  }

  const response = await dispatcher.handle(request);
  writeResponse(response);
}

process.stderr.write(
  `[TaskPilot Agent] JSON-RPC bridge ready. API: ${apiUrl}\n`,
);

function writeResponse(response: unknown): void {
  process.stdout.write(`${JSON.stringify(response)}\n`);
}
