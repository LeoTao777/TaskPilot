# TaskPilot 架构说明

## 总体结构

```text
TaskPilot.Desktop (WPF + MVVM)
        │
        ▼
TaskPilot.Application ──────▶ TaskPilot.Domain
        ▲
        │
TaskPilot.Infrastructure (EF Core + SQLite + Agent process)

TaskPilot.Api (ASP.NET Core Minimal API)
        │
        ▼
TypeScript Agent Runtime (agent/*)
```

## 依赖方向

```text
Desktop        -> Application, Infrastructure
Api            -> Application, Infrastructure
Infrastructure -> Application, Domain
Application    -> Domain
Domain         -> (no project references)
```

## 项目职责

| 项目 | 职责 |
| --- | --- |
| `TaskPilot.Domain` | 实体、枚举、领域规则 |
| `TaskPilot.Application` | 用例契约、DTO、应用服务、仓储抽象 |
| `TaskPilot.Infrastructure` | EF Core DbContext、SQLite、仓储实现、Agent 进程管理 |
| `TaskPilot.Api` | 本地 HTTP API，供 Agent 与后续多端复用 |
| `TaskPilot.AgentHost` | 启动 TypeScript Agent CLI 的薄宿主 |
| `TaskPilot.Desktop` | WPF 界面、MVVM 视图模型 |
| `agent/*` | TypeScript Agent Runtime、工具、CLI |

## 当前骨架范围

- 领域实体与 EF Core 映射已建立。
- 任务服务、仓储和 Minimal API 已打通最小闭环。
- WPF 主窗口包含任务区域与 Agent 对话区域占位视图。
- TypeScript Agent 支持通过 stdio JSON-RPC 调用 `task.*` 工具。
- C# 侧 Agent 领域模型、仓储、进程管理器已存在；协议客户端与 Agent 应用服务仅有接口/桩。
- 工作流、云效集成、Agent 对话循环与大模型接入留待后续阶段。

Agent 相关细节见 [`docs/agent.md`](agent.md)、[`docs/agent-todo.md`](agent-todo.md)、[`docs/agent-protocol.md`](agent-protocol.md)，项目分层依据见 [`docs/spec/project-structure.md`](spec/project-structure.md)。
