import type { LlmCompletionRequest } from "@taskpilot/agent-core";
import {
  createLlmProvider,
  LlmError,
  OpenAiCompatibleProvider,
} from "@taskpilot/agent-core";
import { describe, expect, it } from "vitest";

function createJsonFetch(responseBody: unknown, status = 200) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify(responseBody), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  return { calls, fetchImpl };
}

function createProvider(fetchImpl: typeof fetch, timeoutMs?: number) {
  return new OpenAiCompatibleProvider({
    name: "deepseek",
    baseUrl: "https://api.deepseek.com/",
    apiKey: "test-key",
    model: "deepseek-chat",
    temperature: 0.2,
    maxTokens: 512,
    timeoutMs,
    fetchImpl,
  });
}

describe("OpenAiCompatibleProvider", () => {
  it("sends an OpenAI-compatible request and parses a text completion", async () => {
    const { calls, fetchImpl } = createJsonFetch({
      choices: [{ message: { content: "Hello!" }, finish_reason: "stop" }],
      usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 },
    });
    const provider = createProvider(fetchImpl);

    const result = await provider.complete({
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result).toEqual({
      content: "Hello!",
      finishReason: "stop",
      usage: { promptTokens: 10, completionTokens: 2, totalTokens: 12 },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.deepseek.com/chat/completions");
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer test-key");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      model: "deepseek-chat",
      stream: false,
      temperature: 0.2,
      max_tokens: 512,
      messages: [{ role: "user", content: "hi" }],
    });
  });

  it("maps tools, tool messages and parses tool calls", async () => {
    const { calls, fetchImpl } = createJsonFetch({
      choices: [
        {
          message: {
            content: null,
            tool_calls: [
              {
                id: "call_1",
                type: "function",
                function: { name: "task.list", arguments: "{}" },
              },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
    });
    const provider = createProvider(fetchImpl);
    const request: LlmCompletionRequest = {
      messages: [
        { role: "system", content: "sys" },
        { role: "user", content: "list tasks" },
        {
          role: "assistant",
          content: "",
          toolCalls: [{ id: "call_0", name: "task.list", arguments: {} }],
        },
        { role: "tool", content: "[]", toolCallId: "call_0" },
      ],
      tools: [
        {
          name: "task.list",
          description: "List tasks",
          inputSchema: { type: "object", properties: {} },
        },
      ],
      toolChoice: "auto",
    };

    const result = await provider.complete(request);

    expect(result.content).toBe("");
    expect(result.toolCalls).toEqual([
      { id: "call_1", name: "task.list", arguments: {} },
    ]);
    expect(result.finishReason).toBe("tool_calls");

    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.tool_choice).toBe("auto");
    expect(body.tools).toEqual([
      {
        type: "function",
        function: {
          name: "task.list",
          description: "List tasks",
          parameters: { type: "object", properties: {} },
        },
      },
    ]);
    expect(body.messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "list tasks" },
      {
        role: "assistant",
        content: "",
        tool_calls: [
          {
            id: "call_0",
            type: "function",
            function: { name: "task.list", arguments: "{}" },
          },
        ],
      },
      { role: "tool", tool_call_id: "call_0", content: "[]" },
    ]);
  });

  it("throws INVALID_TOOL_ARGS when tool arguments are not valid JSON", async () => {
    const { fetchImpl } = createJsonFetch({
      choices: [
        {
          message: {
            content: null,
            tool_calls: [
              {
                id: "call_1",
                function: { name: "task.create", arguments: "{oops" },
              },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
    });
    const provider = createProvider(fetchImpl);

    await expect(
      provider.complete({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ code: "INVALID_TOOL_ARGS" });
  });

  it("maps HTTP errors with status and retryable flag", async () => {
    const unauthorized = createProvider(
      createJsonFetch({ error: { message: "Authentication Fails" } }, 401)
        .fetchImpl,
    );
    await expect(
      unauthorized.complete({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({
      code: "HTTP",
      status: 401,
      retryable: false,
      message: expect.stringContaining("Authentication Fails"),
    });

    const serverError = createProvider(
      createJsonFetch({ error: { message: "Server Error" } }, 500).fetchImpl,
    );
    await expect(
      serverError.complete({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({
      code: "HTTP",
      status: 500,
      retryable: true,
    });
  });

  it("throws BAD_RESPONSE for malformed payloads", async () => {
    const provider = createProvider(createJsonFetch({ choices: [] }).fetchImpl);
    await expect(
      provider.complete({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ code: "BAD_RESPONSE" });
  });

  it("throws TIMEOUT when the request exceeds timeoutMs", async () => {
    const fetchImpl: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(
            init.signal?.reason ?? new DOMException("Aborted", "AbortError"),
          );
        });
      });
    const provider = createProvider(fetchImpl, 10);

    await expect(
      provider.complete({ messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ code: "TIMEOUT" });
  });

  it("throws ABORTED when the caller aborts the request", async () => {
    const fetchImpl: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(
            init.signal?.reason ?? new DOMException("Aborted", "AbortError"),
          );
        });
      });
    const provider = createProvider(fetchImpl, 60_000);
    const controller = new AbortController();

    const promise = provider.complete({
      messages: [{ role: "user", content: "hi" }],
      signal: controller.signal,
    });
    controller.abort();

    await expect(promise).rejects.toMatchObject({ code: "ABORTED" });
  });

  it("creates a provider from config and rejects unknown provider names", () => {
    const config = {
      defaultProvider: "deepseek",
      providers: {
        deepseek: {
          type: "openai-compatible" as const,
          baseUrl: "https://api.deepseek.com",
          apiKey: "test-key",
          model: "deepseek-chat",
        },
      },
    };

    const provider = createLlmProvider(config);
    expect(provider).toBeInstanceOf(OpenAiCompatibleProvider);
    expect(provider.name).toBe("deepseek");

    expect(() =>
      createLlmProvider(config, { providerName: "missing" }),
    ).toThrowError(LlmError);
  });
});
