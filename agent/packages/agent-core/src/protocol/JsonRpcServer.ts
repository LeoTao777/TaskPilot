import type {
  JsonRpcError,
  JsonRpcHandler,
  JsonRpcRequest,
  JsonRpcResponse,
} from "@taskpilot/agent-shared";

export class JsonRpcDispatcher {
  private readonly handlers = new Map<
    string,
    JsonRpcHandler<unknown, unknown>
  >();

  register<TParams, TResult>(
    method: string,
    handler: JsonRpcHandler<TParams, TResult>,
  ): this {
    this.handlers.set(
      method,
      handler as unknown as JsonRpcHandler<unknown, unknown>,
    );
    return this;
  }

  hasMethod(method: string): boolean {
    return this.handlers.has(method);
  }

  async handle<TResult = unknown>(
    request: JsonRpcRequest<unknown>,
  ): Promise<JsonRpcResponse<TResult>> {
    const id = request.id ?? null;

    if (request.jsonrpc !== "2.0" || typeof request.method !== "string") {
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32600,
          message: "Invalid Request",
        },
      };
    }

    const handler = this.handlers.get(request.method);
    if (!handler) {
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32601,
          message: `Method not found: ${request.method}`,
        },
      };
    }

    try {
      const result = await handler(request.params, request);
      return {
        jsonrpc: "2.0",
        id,
        result: result as TResult,
      };
    } catch (error) {
      return {
        jsonrpc: "2.0",
        id,
        error: toRpcError(error),
      };
    }
  }
}

function toRpcError(error: unknown): JsonRpcError {
  if (error instanceof Error) {
    return {
      code: -32603,
      message: error.message,
    };
  }

  return {
    code: -32603,
    message: "Internal error",
  };
}
