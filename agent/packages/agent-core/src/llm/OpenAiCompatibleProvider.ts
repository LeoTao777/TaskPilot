import {
  type LlmCompletion,
  type LlmCompletionRequest,
  LlmError,
  type LlmFinishReason,
  type LlmMessage,
  type LlmProvider,
  type LlmToolCall,
  type LlmToolDefinition,
} from "./LlmProvider.js";

export interface OpenAiCompatibleProviderOptions {
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 60_000;

export class OpenAiCompatibleProvider implements LlmProvider {
  readonly name: string;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly temperature?: number;
  private readonly maxTokens?: number;
  private readonly timeoutMs: number;
  private readonly headers: Record<string, string>;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OpenAiCompatibleProviderOptions) {
    this.name = options.name;
    this.model = options.model;
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.temperature = options.temperature;
    this.maxTokens = options.maxTokens;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.headers = options.headers ?? {};
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  async complete(request: LlmCompletionRequest): Promise<LlmCompletion> {
    const body = this.buildRequestBody(request);
    const controller = new AbortController();
    const externalSignal = request.signal;

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, {
          once: true,
        });
      }
    }

    try {
      const response = await this.fetchImpl(
        `${this.baseUrl}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
            ...this.headers,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        const errorBody = await response.text();
        throw new LlmError(
          "HTTP",
          `LLM request failed with status ${response.status}: ${extractErrorMessage(errorBody)}`,
          {
            status: response.status,
            retryable: response.status === 429 || response.status >= 500,
          },
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch (cause) {
        throw new LlmError(
          "BAD_RESPONSE",
          "LLM response body is not valid JSON",
          { cause },
        );
      }

      return parseCompletion(payload);
    } catch (error) {
      if (error instanceof LlmError) {
        throw error;
      }
      if (timedOut) {
        throw new LlmError(
          "TIMEOUT",
          `LLM request timed out after ${this.timeoutMs}ms`,
          { retryable: true, cause: error },
        );
      }
      if (externalSignal?.aborted) {
        throw new LlmError("ABORTED", "LLM request was aborted by the caller", {
          cause: error,
        });
      }
      throw new LlmError(
        "NETWORK",
        `LLM request failed: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true, cause: error },
      );
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    }
  }

  private buildRequestBody(
    request: LlmCompletionRequest,
  ): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model: this.model,
      messages: request.messages.map(toOpenAiMessage),
      stream: false,
    };

    const temperature = request.temperature ?? this.temperature;
    if (temperature !== undefined) {
      body.temperature = temperature;
    }

    const maxTokens = request.maxTokens ?? this.maxTokens;
    if (maxTokens !== undefined) {
      body.max_tokens = maxTokens;
    }

    if (request.tools && request.tools.length > 0) {
      body.tools = request.tools.map(toOpenAiTool);
    }

    if (request.toolChoice) {
      body.tool_choice = request.toolChoice;
    }

    return body;
  }
}

function toOpenAiMessage(message: LlmMessage): Record<string, unknown> {
  if (message.role === "assistant") {
    const result: Record<string, unknown> = {
      role: "assistant",
      content: message.content,
    };
    if (message.toolCalls && message.toolCalls.length > 0) {
      result.tool_calls = message.toolCalls.map((toolCall) => ({
        id: toolCall.id,
        type: "function",
        function: {
          name: toolCall.name,
          arguments: JSON.stringify(toolCall.arguments ?? {}),
        },
      }));
    }
    return result;
  }

  if (message.role === "tool") {
    return {
      role: "tool",
      tool_call_id: message.toolCallId,
      content: message.content,
    };
  }

  return { role: message.role, content: message.content };
}

function toOpenAiTool(tool: LlmToolDefinition): Record<string, unknown> {
  return {
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema ?? { type: "object", properties: {} },
    },
  };
}

interface OpenAiChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

function parseCompletion(payload: unknown): LlmCompletion {
  if (typeof payload !== "object" || payload === null) {
    throw new LlmError("BAD_RESPONSE", "LLM response must be a JSON object");
  }

  const response = payload as OpenAiChatCompletionResponse;
  const choice = response.choices?.[0];
  const message = choice?.message;
  if (!choice || !message) {
    throw new LlmError(
      "BAD_RESPONSE",
      "LLM response did not contain choices[0].message",
    );
  }

  const toolCalls: LlmToolCall[] = [];
  for (const [index, raw] of (message.tool_calls ?? []).entries()) {
    const id = raw.id;
    const name = raw.function?.name;
    if (!id || !name) {
      throw new LlmError(
        "BAD_RESPONSE",
        `LLM response contained a tool call without id or name (index ${index})`,
      );
    }

    const rawArguments = raw.function?.arguments ?? "";
    let args: unknown = {};
    if (rawArguments.trim() !== "") {
      try {
        args = JSON.parse(rawArguments);
      } catch (cause) {
        throw new LlmError(
          "INVALID_TOOL_ARGS",
          `Failed to parse arguments for tool call "${name}" (id ${id}): ${rawArguments}`,
          { cause },
        );
      }
    }

    toolCalls.push({ id, name, arguments: args });
  }

  const completion: LlmCompletion = {
    content: message.content ?? "",
  };

  if (toolCalls.length > 0) {
    completion.toolCalls = toolCalls;
  }

  const finishReason = mapFinishReason(choice.finish_reason);
  if (finishReason) {
    completion.finishReason = finishReason;
  }

  if (response.usage) {
    completion.usage = {
      promptTokens: response.usage.prompt_tokens ?? 0,
      completionTokens: response.usage.completion_tokens ?? 0,
      totalTokens: response.usage.total_tokens ?? 0,
    };
  }

  return completion;
}

function mapFinishReason(
  raw: string | null | undefined,
): LlmFinishReason | undefined {
  if (!raw) {
    return undefined;
  }
  switch (raw) {
    case "stop":
    case "tool_calls":
    case "length":
    case "content_filter":
      return raw;
    default:
      return "unknown";
  }
}

function extractErrorMessage(body: string): string {
  if (!body) {
    return "empty response body";
  }
  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: unknown };
      message?: unknown;
    };
    if (typeof parsed.error?.message === "string") {
      return parsed.error.message;
    }
    if (typeof parsed.message === "string") {
      return parsed.message;
    }
  } catch {
    // Fall through to raw body.
  }
  return body.length > 500 ? `${body.slice(0, 500)}...` : body;
}
