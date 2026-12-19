import { JsonRpcDispatcher, ToolRegistry } from "@taskpilot/agent-core";
import type { JsonRpcRequest, TaskDto } from "@taskpilot/agent-shared";
import { createTaskTools, TaskApiClient } from "@taskpilot/agent-tools";
import { describe, expect, it } from "vitest";

describe("agent-core", () => {
  it("registers and executes tools", async () => {
    const registry = new ToolRegistry();
    registry.register({
      name: "echo",
      description: "Echo input",
      async execute(input) {
        return input;
      },
    });

    await expect(registry.execute("echo", { text: "hello" })).resolves.toEqual({
      text: "hello",
    });
    expect(registry.list()).toHaveLength(1);
  });

  it("returns method not found for unknown JSON-RPC methods", async () => {
    const dispatcher = new JsonRpcDispatcher();
    const response = await dispatcher.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "missing.method",
    });

    expect(response.error?.code).toBe(-32601);
  });
});

describe("agent-tools", () => {
  it("registers task tools against the API client", async () => {
    const client = new TaskApiClient({
      baseUrl: "http://localhost:5261",
      fetchImpl: async () =>
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    });

    const registry = new ToolRegistry();
    for (const tool of createTaskTools(client)) {
      registry.register(tool);
    }

    expect(registry.list().map((tool) => tool.name)).toEqual([
      "task.create",
      "task.list",
      "task.complete",
      "task.delete",
    ]);

    await expect(registry.execute("task.list", {})).resolves.toEqual([]);
  });
});

describe("json-rpc request shape", () => {
  it("accepts a JSON-RPC request object", () => {
    const request: JsonRpcRequest = {
      jsonrpc: "2.0",
      id: "test",
      method: "task.list",
    };

    expect(request.jsonrpc).toBe("2.0");
    expect(request.method).toBe("task.list");
    expect(Array.isArray([] as TaskDto[])).toBe(true);
  });
});
