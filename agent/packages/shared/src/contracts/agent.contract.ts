export type JsonRpcId = string | number;

export interface JsonRpcRequest<TParams = unknown> {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: TParams;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResponse<TResult = unknown> {
  jsonrpc: "2.0";
  id: JsonRpcId | null;
  result?: TResult;
  error?: JsonRpcError;
}

export interface ToolContext {
  sessionId?: string;
}

export interface AgentTool<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  execute(input: TInput, context: ToolContext): Promise<TOutput>;
}

export type JsonRpcHandler<TParams = unknown, TResult = unknown> = (
  params: TParams | undefined,
  request: JsonRpcRequest<TParams>,
) => Promise<TResult> | TResult;
