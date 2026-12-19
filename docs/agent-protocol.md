# Agent 协议

当前采用 **JSON-RPC 2.0 over stdio**，每行一个 JSON 对象。

协议契约位于 `contracts/agent-protocol/jsonrpc.md`。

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

## 对齐约定

- C# 枚举通过 `JsonStringEnumConverter` 序列化为字符串。
- TypeScript 端 `TaskStatus` / `TaskPriority` 使用同名联合类型。
- 共享 schema 位于 `contracts/schemas/task.schema.json`。
