export interface LlmMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

export interface LlmToolDefinition {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
}

export interface LlmCompletionRequest {
  messages: LlmMessage[];
  tools?: LlmToolDefinition[];
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: unknown;
}

export interface LlmCompletion {
  content: string;
  toolCalls?: LlmToolCall[];
}

export interface LlmProvider {
  complete(request: LlmCompletionRequest): Promise<LlmCompletion>;
}
