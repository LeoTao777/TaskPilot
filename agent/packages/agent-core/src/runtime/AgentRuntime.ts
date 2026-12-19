import type { AgentTool, ToolContext } from "@taskpilot/agent-shared";
import { ConversationMemory } from "../memory/ConversationMemory.js";
import type { ToolRegistry } from "./ToolRegistry.js";

export class AgentRuntime {
  constructor(
    private readonly tools: ToolRegistry,
    readonly memory: ConversationMemory = new ConversationMemory(),
  ) {}

  registerTool(tool: AgentTool<unknown, unknown>): void {
    this.tools.register(tool);
  }

  listTools(): AgentTool<unknown, unknown>[] {
    return this.tools.list();
  }

  async invokeTool<TResult>(
    name: string,
    input: unknown,
    context: ToolContext = {},
  ): Promise<TResult> {
    return this.tools.execute<unknown, TResult>(name, input, context);
  }
}
