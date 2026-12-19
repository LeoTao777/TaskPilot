import type { AgentTool, ToolContext } from "@taskpilot/agent-shared";

export class ToolRegistry {
  private readonly tools = new Map<string, AgentTool<unknown, unknown>>();

  register(tool: AgentTool<unknown, unknown>): this {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool is already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, tool);
    return this;
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  get(name: string): AgentTool<unknown, unknown> | undefined {
    return this.tools.get(name);
  }

  list(): AgentTool<unknown, unknown>[] {
    return [...this.tools.values()];
  }

  async execute<TInput, TOutput>(
    name: string,
    input: TInput,
    context: ToolContext = {},
  ): Promise<TOutput> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    return (await tool.execute(input, context)) as TOutput;
  }
}
