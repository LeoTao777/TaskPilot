# Agent 现状说明（骨架与基础能力）

本文档描述当前仓库中与 Agent 相关的骨架结构、已经具备的基础能力、边界与缺口。
待办事项见 [`docs/agent-todo.md`](agent-todo.md)，协议细节见 [`docs/agent-protocol.md`](agent-protocol.md)，包分级依据见 [`docs/spec/project-structure.md`](spec/project-structure.md)。

## 1. 总体结构

```text
WPF Desktop / TaskPilot.AgentHost / 未来宿主
        │
        │  (计划) AgentProtocolClient -> stdio 行协议
        ▼
TaskPilot.Infrastructure.AgentRuntime
  ├─ AgentProcessManager   启动/停止 node 子进程
  ├─ IAgentProtocolClient  仅接口，尚未实现
  └─ AgentProcessOptions   NodeExecutable / EntryPoint / ApiBaseUrl / WorkingDirectory
        │
        │  JSON-RPC 2.0 over stdio（每行一个 JSON 对象）
        ▼
agent-cli (TypeScript)
        │  JsonRpcDispatcher
        ▼
agent-core (AgentRuntime / ToolRegistry / ConversationMemory / LlmProvider 接口)
        │  agent-tools (TaskApiClient + task.* 工具)
        ▼
TaskPilot.Api (/api/tasks)
        ▼
SQLite (EF Core)
```

说明：

- Agent 做成独立进程，业务规则仍集中在 .NET 端（见 ADR 0002）。
- Agent 不直接访问 SQLite，工具通过本地 HTTP API 读写数据。
- 当前“已跑通”的闭环仅到 **JSON-RPC 调用工具 → HTTP API → SQLite**，尚未接入大模型对话循环。

## 2. TypeScript 侧（`agent/`，pnpm workspace）

### 2.1 包职责

| 包 | 路径 | 职责 | 现状 |
| --- | --- | --- | --- |
| `@taskpilot/agent-shared` | `agent/packages/shared` | JSON-RPC 与工具契约类型、任务 DTO | 已有类型，无运行时逻辑 |
| `@taskpilot/agent-core` | `agent/packages/agent-core` | Runtime、工具注册、RPC 分发、会话内存、LLM 接口 | 核心容器已有，LLM/对话循环缺失 |
| `@taskpilot/agent-tools` | `agent/packages/agent-tools` | `TaskApiClient` 与 `task.*` 工具 | 4 个工具可用 |
| `@taskpilot/agent-cli` | `agent/packages/agent-cli` | stdio JSON-RPC 入口与 readline 串行队列 | 可用 |
| 测试 | `agent/tests/agent-core.test.ts` | Vitest 基础测试 | 覆盖工具注册/执行、未知方法、RPC 请求结构 |

### 2.2 `agent-shared` 提供的类型

- JSON-RPC：`JsonRpcId`、`JsonRpcRequest<TParams>`、`JsonRpcResponse<TResult>`、`JsonRpcError`、`JsonRpcHandler<TParams, TResult>`。
- 工具：`AgentTool<TInput, TOutput>`（`name`、`description`、`inputSchema?`、`execute(input, context)`）、`ToolContext { sessionId?: string }`。
- 任务契约：`TaskStatus`、`TaskPriority`、`TaskDto`、`CreateTaskInput`、`UpdateTaskInput`（与 C# 序列化约定对齐：枚举按字符串）。

### 2.3 `agent-core` 现有能力

| 组件 | 文件 | 已提供的能力 | 限制 |
| --- | --- | --- | --- |
| `ToolRegistry` | `src/runtime/ToolRegistry.ts` | `register` / `has` / `get` / `list` / `execute`；重名注册抛错 | 不校验 `inputSchema`；无超时、重试、权限控制 |
| `AgentRuntime` | `src/runtime/AgentRuntime.ts` | `registerTool` / `listTools` / `invokeTool(name, input, context)`；持有 `ConversationMemory` | 无对话循环、不写入历史、无 system prompt、无 tool 调用审批 |
| `JsonRpcDispatcher` | `src/protocol/JsonRpcServer.ts` | `register` / `hasMethod` / `handle`；校验 `jsonrpc === "2.0"` 与 `method`；错误映射 `-32600` / `-32601` / `-32603` | 不支持 batch；不区分 notification（无 id 也会输出一行响应）；不支持服务端主动推送/流式事件 |
| `ConversationMemory` | `src/memory/ConversationMemory.ts` | 内存 `ConversationEntry[]`：`add` / `getAll` / `clear`，含 `role`、`content`、`createdAt` | 仅内存；`AgentRuntime` 未调用它；无裁剪/摘要/持久化；无 tool_call 结构化字段 |
| `LlmProvider` | `src/llm/LlmProvider.ts` | 仅接口：`LlmMessage`、`LlmToolDefinition`、`LlmCompletionRequest`、`LlmToolCall`、`LlmCompletion`、`LlmProvider.complete` | 无任何实现；无流式；`LlmMessage` 缺少 `tool_calls` / `tool_call_id` 等字段 |

### 2.4 `agent-tools` 现有能力

- `TaskApiClient`：基于 `fetch`，baseUrl 解析顺序为构造参数 → `TASKPILOT_API_URL` → `http://localhost:5261`；支持 `listTasks` / `createTask` / `completeTask` / `deleteTask`；非 2xx 抛错，204 返回 `undefined`。
- 工具集（`createTaskTools(client)`）：
  - `task.create`（输入 `CreateTaskInput`）
  - `task.list`
  - `task.complete`（`{ taskId }`）
  - `task.delete`（`{ taskId }`，返回 `{ deleted: true }`）
- 每个工具都带 JSON Schema 形式的 `inputSchema` 描述，但目前仅用于展示/给 LLM，不做运行时校验。

### 2.5 `agent-cli` 现有能力

- 从环境变量读取 `TASKPILOT_API_URL`，构造 `TaskApiClient`。
- 注册工具与 RPC 方法：`agent.ping`、`agent.tools.list`、`task.list`、`task.create`、`task.complete`、`task.delete`。
- `readline` 逐行读取 stdin，通过 Promise 队列串行处理请求。
- 解析失败返回 `-32700`；日志写到 stderr，stdout 只输出响应 JSON。

## 3. .NET 侧

### 3.1 Domain（`src/TaskPilot.Domain/Agents/`）

| 实体 | 字段/行为 | EF 映射 |
| --- | --- | --- |
| `AgentSession` | `Title`、`Messages`、`Create(title?)`、`AddMessage(role, content, toolName?)` | `AgentSessions` 表，级联删除消息 |
| `AgentMessage` | `SessionId`、`Role(System/User/Assistant/Tool)`、`Content`、`ToolName` | `AgentMessages` 表，枚举存字符串 |
| `AgentAction` | `SessionId`、`ToolName`、`InputJson`、`OutputJson`、`Succeeded`、`Complete` / `Fail` | `AgentActions` 表 |

### 3.2 Application

- `IAgentSessionRepository`：`GetAllAsync` / `GetByIdAsync`（含按时间排序的 Messages）/ `AddAsync`，已有实现 `AgentSessionRepository`。
- `IAgentService`：目前只有 `CreateSessionAsync(string? title)`，**无实现类**。

### 3.3 Infrastructure（`src/TaskPilot.Infrastructure/AgentRuntime/`）

- `AgentProcessOptions`：`NodeExecutable`、`EntryPoint`、`ApiBaseUrl`、`WorkingDirectory`。
- `AgentProcessManager`：成功启动 node 子进程并注入 `TASKPILOT_API_URL`，可停止/释放；已重定向 stdin/stdout/stderr，但**尚未读写管道**。
- `IAgentProtocolClient`：只有接口 `SendAsync<T>(method, parameters, ct)` 返回 `AgentRpcResponse<T>(Result, Error)`，**无实现**。
- 上述组件均**未在 `DependencyInjection.cs` 注册**。

### 3.4 AgentHost

- `src/TaskPilot.AgentHost/Program.cs`：定位 `agent/packages/agent-cli/dist/index.js`（参数 → `TASKPILOT_AGENT_ENTRY` → 向上查找），拉起 node 进程并等待退出；不做 RPC 通信。

### 3.5 Desktop

- `AgentChatViewModel`：`Messages`（字符串集合）与 `MessageInput`，无发送/流式/工具展示逻辑。
- `AgentChatView.xaml`：占位界面，输入框与发送按钮均为禁用状态。
- `appsettings.json` 已预留 `Agent: { ApiBaseUrl, EntryPoint }`，但未绑定到 DI。

### 3.6 API

- `TaskPilot.Api` 提供 `/api/tasks` 的查询/创建/完成/删除接口，是 `task.*` 工具的数据来源；当前用 `EnsureCreated` 初始化数据库。

## 4. 已提供的能力一览

| 能力 | 状态 |
| --- | --- |
| 工具注册与执行（`ToolRegistry` / `AgentRuntime.invokeTool`） | 已实现 |
| JSON-RPC 2.0 行协议分发（stdin/stdout） | 已实现（无 notification/batch/推送） |
| `task.*` 工具与 HTTP API 闭环 | 已实现 |
| Agent 会话/消息/动作领域模型与持久化仓储 | 已实现（无服务层使用） |
| 对话内存（`ConversationMemory`） | 基础实现，未接入 Runtime |
| LLM Provider 抽象 | 仅接口 |
| Agent 进程启动/停止（`AgentProcessManager`） | 部分实现（无管道通信） |
| C# ↔ Agent 协议客户端 | 仅接口 |
| Agent 应用服务（会话、对话、动作记录） | 仅 `CreateSessionAsync` 声明 |
| WPF Agent 面板 | 占位 |

## 5. 现有边界与约束

- 没有 LLM 调用、工具调用循环、流式输出、取消与最大步数控制。
- `inputSchema` 只是描述，不做输入校验。
- 工具无权限/确认机制（`task.delete` 等写操作会被直接执行）。
- 协议没有会话上下文参数；`ToolContext.sessionId` 已在类型中预留但未使用。
- 没有服务端 → 宿主的主动事件通道（无法推送 token、工具调用进度）。
- 没有对话持久化路径：C# 已有表结构，TS 侧只有内存记忆，两者未打通。
- 没有 Agent 运行时配置注入（模型、API Key、超时等）。

## 6. 建议的主要扩展点

| 方向 | 位置 |
| --- | --- |
| LLM Provider 实现与流式 | `agent/packages/agent-core/src/llm/` |
| 对话循环（LLM ↔ 工具） | `agent-core/src/runtime/`（新增或扩展 `AgentRuntime`） |
| 输入校验与工具策略 | `agent-core/src/runtime/ToolRegistry.ts` 或独立校验模块 |
| 新 RPC 方法与事件推送 | `agent/packages/agent-cli/src/index.ts`、`JsonRpcServer.ts`、`agent-shared` |
| C# 协议客户端实现 | `src/TaskPilot.Infrastructure/AgentRuntime/AgentProtocolClient.cs` |
| Agent 应用服务实现与 DI 注册 | `src/TaskPilot.Application/Contracts/`、`src/TaskPilot.Infrastructure/DependencyInjection.cs` |
| Desktop 对话界面接线 | `src/TaskPilot.Desktop/ViewModels/AgentChatViewModel.cs`、`Views/AgentChatView.xaml` |
