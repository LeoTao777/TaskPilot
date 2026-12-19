# Agent 协议

当前采用 **JSON-RPC 2.0 over stdio**，每行一个 JSON 对象（stdin 请求、stdout 响应、stderr 日志）。

协议契约位于 `contracts/agent-protocol/jsonrpc.md`。现状说明见 [`docs/agent.md`](agent.md)，待办见 [`docs/agent-todo.md`](agent-todo.md)。

## 为什么先用 stdio

- 本地桌面应用无需额外端口或鉴权。
- 进程生命周期由 WPF / AgentHost 管理。
- 后续可以平滑替换为 HTTP + WebSocket / SignalR。

## 工具调用流程

```text
WPF / AgentHost
    -> agent-cli (JSON-RPC)
        -> agent-core ToolRegistry
            -> task.* tool
                -> TaskPilot.Api (/api/tasks)
                    -> SQLite
```

## 已实现的方法

| Method | Params | Result | 说明 |
| --- | --- | --- | --- |
| `agent.ping` | 无 | `{ ok: true, timestamp }` | 健康检查 |
| `agent.tools.list` | 无 | `{ name, description }[]` | 列出已注册工具 |
| `task.list` | 无 | `TaskDto[]` | 查询任务 |
| `task.create` | `CreateTaskInput` | `TaskDto` | 创建任务 |
| `task.complete` | `{ taskId }` | `TaskDto` | 完成任务 |
| `task.delete` | `{ taskId }` | `{ deleted: true }` | 删除任务 |

## 错误码

| Code | 含义 |
| --- | --- |
| `-32700` | Parse error（JSON 解析失败，`agent-cli` 返回） |
| `-32600` | Invalid Request（缺少/非法的 `jsonrpc` 或 `method`） |
| `-32601` | Method not found |
| `-32603` | Internal error（handler 抛出的异常） |

## 当前协议限制

- 严格“请求 → 响应”：不支持 batch，不区分 notification（无 `id` 仍会输出响应）。
- 不支持服务端主动推送（流式 token、工具进度等）；后续需新增通知格式（如 `agent.event`）。
- 没有会话上下文参数；`ToolContext.sessionId` 已预留但未使用，会话历史由调用方维护（规划由 C# 持久化并随请求传入）。
- 没有取消方法（规划 `agent.cancel`）。
- 业务错误统一落到 `-32603`，尚未区分工具错误、输入校验错误与 LLM 错误。

## 规划中的方法（P1）

| Method | Params | Result | 说明 |
| --- | --- | --- | --- |
| `agent.chat` | `{ sessionId?, messages, model?, maxSteps? }` | `{ message, toolCalls[] }` | 执行一轮对话（含工具调用循环），详见 `docs/agent-todo.md` |
| `agent.cancel` | `{ requestId }` | `{ cancelled: true }` | 取消进行中的对话/流式输出 |

## 对齐约定

- C# 枚举通过 `JsonStringEnumConverter` 序列化为字符串。
- TypeScript 端 `TaskStatus` / `TaskPriority` 使用同名联合类型。
- 共享 schema 位于 `contracts/schemas/task.schema.json`。
