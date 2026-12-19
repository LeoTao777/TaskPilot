# Agent 开发 TODO

对应现状说明见 [`docs/agent.md`](agent.md)，分层依据见 [`docs/spec/project-structure.md`](spec/project-structure.md)。以下按依赖顺序分为 P0 / P1 / P2，并标注涉及文件与验收标准。

图例：`[ ]` 待办，`[x]` 已完成。

## P0：打通宿主 ↔ Agent 进程（无 LLM 也能端到端验证）

- [ ] **实现 `IAgentProtocolClient`**
  - 文件：`src/TaskPilot.Infrastructure/AgentRuntime/AgentProtocolClient.cs`
  - 内容：向 `AgentProcessManager` 的 stdin 写入单行 JSON-RPC 请求；读取 stdout 行并按 `id` 关联响应；处理进程退出/启动失败；支持取消。
  - 验收：可从 C# 调用 `agent.ping` / `agent.tools.list` / `task.list` 并反序列化结果；并行请求不串包；内部错误返回 `AgentRpcResponse.Error`。
- [ ] **增强 `AgentProcessManager` 的管道与生命周期**
  - 文件：`src/TaskPilot.Infrastructure/AgentRuntime/AgentProcessManager.cs`
  - 内容：暴露 stdin 写入/按行读取 stdout/stderr 的通道；转发 stderr 日志；可配置超时与优雅关闭；避免 `Process` 阻塞与僵尸进程。
  - 验收：客户端可稳定收发；进程退出时挂起请求被终止；`DisposeAsync` 可重复调用。
- [ ] **注册 Agent 运行时 DI 与配置绑定**
  - 文件：`src/TaskPilot.Infrastructure/DependencyInjection.cs`、`src/TaskPilot.Desktop/appsettings.json`（已有 `Agent` 段）
  - 内容：将 `Agent:ApiBaseUrl` / `Agent:EntryPoint` 绑定到 `AgentProcessOptions`；注册 `AgentProcessManager`、`IAgentProtocolClient`。
  - 验收：Desktop/AgentHost 通过 DI 获取客户端，无需硬编码路径；`Agent:EntryPoint` 相对路径能解析到 `agent/packages/agent-cli/dist/index.js`。
- [ ] **新增 `AGENT_NOT_FOUND` 等可区分错误码约定**
  - 文件：`contracts/agent-protocol/jsonrpc.md`、`docs/agent-protocol.md`、`JsonRpcServer.ts`
  - 内容：明确业务错误码（如工具不存在、输入校验失败、LLM 失败、取消）与服务端内部错误的区分。
  - 验收：TS 端错误能按码映射到 C# 端异常/结果；契约文档与实现一致。

## P1：接入大模型与对话循环（MVP Agent）

- [ ] **完善 LLM 消息与工具调用类型**
  - 文件：`agent/packages/agent-core/src/llm/LlmProvider.ts`、`agent/packages/shared/src/contracts/agent.contract.ts`
  - 内容：`LlmMessage` 增加 `toolCallId` / `toolCalls`（或等价结构）；补 `LlmCompletionRequest` 的 `toolChoice`、超时/取消信号；明确流式事件类型。
  - 验收：能表达多轮 tool_call ↔ tool_result 消息序列；类型检查与现有测试通过。
- [ ] **实现至少一个 `LlmProvider`**
  - 文件：`agent/packages/agent-core/src/llm/`（新增实现文件并在 `index.ts` 导出）
  - 内容：OpenAI 兼容接口（或指定厂商）实现：请求/响应映射、错误处理、取消、可选流式；配置通过环境变量或构造参数注入（模型、baseUrl、apiKey、超时）。
  - 验收：用 mock HTTP 的 Vitest 覆盖普通回复、toolCalls、错误/超时场景。
- [ ] **实现对话循环（Agent Loop）**
  - 文件：`agent/packages/agent-core/src/runtime/AgentRuntime.ts`（或新增 `AgentLoop.ts`）
  - 内容：system prompt + 历史消息 + 工具定义 → 调 LLM → 若返回 `toolCalls` 则经 `ToolRegistry.execute` 执行并回填 tool 结果 → 循环直到无工具调用或达到 `maxSteps`；把每步消息写入 `ConversationMemory`；记录工具调用失败为错误结果而不是中断循环。
  - 验收：单测覆盖“纯文本回复”“一次工具调用后回复”“多步工具调用”“达到 maxSteps 截断”“工具抛错后继续”。
- [ ] **`ConversationMemory` 结构化与裁剪**
  - 文件：`agent/packages/agent-core/src/memory/ConversationMemory.ts`
  - 内容：条目支持 toolName/toolCallId/工具参数与结果；提供最大条数/token 预算的裁剪策略（保留 system 与最近消息）；支持按会话导入/导出消息数组。
  - 验收：裁剪后角色顺序合法；runtime 真正写入并读取记忆。
- [ ] **工具输入校验与安全策略**
  - 文件：`agent/packages/agent-core/src/runtime/ToolRegistry.ts` 或新增校验模块
  - 内容：基于 `inputSchema` 做运行时校验（可引入 JSON Schema 校验库）；写操作（如 `task.delete`、`task.complete`）支持确认/白名单策略。
  - 验收：非法输入返回明确错误；未授权写操作被拒绝且有测试。
- [ ] **新增 RPC 方法：会话对话**
  - 文件：`agent/packages/agent-cli/src/index.ts`、`contracts/agent-protocol/jsonrpc.md`、`docs/agent-protocol.md`
  - 内容：`agent.chat`（传入 sessionId、消息历史或 user message、模型配置）、`agent.cancel`；返回 assistant 最终消息与本次工具调用记录（toolName/input/output/success）。
  - 验收：能通过 CLI 完成“用户提问 → 调用 task.create → 返回结果”的完整回合。

## P1：C# 应用层与持久化打通

- [ ] **实现 `IAgentService` 与 `AgentService`**
  - 文件：`src/TaskPilot.Application/Contracts/IAgentService.cs`（扩展契约）、`src/TaskPilot.Application/Agents/AgentService.cs`（新增）
  - 内容：创建/列出/加载会话；发送用户消息；调用 `IAgentProtocolClient` 执行对话；把用户/助手/工具消息写入 `AgentSession`，把每次工具调用写入 `AgentAction`（成功与失败）；保存状态。
  - 验收：应用层测试（mock 协议客户端 + InMemory/SQLite）覆盖会话创建、发消息、工具动作落库。
- [ ] **扩展 `IAgentSessionRepository` 查询/更新能力**
  - 文件：`src/TaskPilot.Application/Abstractions/IAgentSessionRepository.cs`、`src/TaskPilot.Infrastructure/Repositories/AgentSessionRepository.cs`
  - 内容：按会话附带 `AgentActions` 查询、更新/保存消息、按更新时间排序与分页。
  - 验收：仓储测试通过；不产生 N+1 查询。
- [ ] **会话状态与 Agent 上下文传递策略落地**
  - 内容：确定会话上下文由 C# 持久化并通过 `agent.chat` 参数传入（推荐，agent 进程保持无状态），并在契约文档中写明；`ToolContext.sessionId` 由 C# 侧传入并贯穿工具执行。
  - 验收：重启 Agent 进程后历史会话可继续；协议文档更新。
- [ ] **Agent 运行时配置模型**
  - 文件：`src/TaskPilot.Infrastructure/AgentRuntime/AgentProcessOptions.cs`、Desktop `appsettings.json`
  - 内容：模型、apiKey（建议走环境变量或系统凭据，不落明文配置）、maxSteps、超时、工具白名单。
  - 验收：配置可绑定、缺少必要配置时给出清晰错误。

## P2：桌面端与体验

- [ ] **AgentChatViewModel 接入真实服务**
  - 文件：`src/TaskPilot.Desktop/ViewModels/AgentChatViewModel.cs`
  - 内容：发送消息命令、流式/非流式显示、加载状态、错误提示、取消、工具调用状态展示、会话切换与新建。
  - 验收：界面可完成一轮真实对话并看到工具调用结果；异常时有可见错误信息。
- [ ] **AgentChatView.xaml 去除禁用占位**
  - 文件：`src/TaskPilot.Desktop/Views/AgentChatView.xaml`
  - 内容：消息列表（用户/助手/工具区分样式）、输入框、发送/停止按钮、自动滚动。
  - 验收：手动验证交互正常，不影响现有任务视图。
- [ ] **Desktop 启动时拉起/复用 Agent 进程**
  - 文件：`src/TaskPilot.Desktop/App.xaml.cs` 或宿主启动逻辑
  - 内容：应用启动时确保 Agent 进程就绪、退出时优雅停止；失败时在 Agent 面板提示并可重试；不阻塞主窗口启动。
  - 验收：冷启动/退出无残留 node 进程；Agent 不可用时 UI 有降级提示。
- [ ] **Agent 事件流（如采用流式）**
  - 文件：`JsonRpcServer.ts`、`agent-cli/src/index.ts`、`AgentProtocolClient.cs`
  - 内容：定义服务端通知格式（如 `agent.event`：delta、tool_call、tool_result、done、error）与 C# 事件回调/`IAsyncEnumerable`。
  - 验收：流式 token 与工具事件可增量显示；取消可中止 LLM 请求。

## P2：测试、可观测性与文档

- [ ] **补充 TypeScript 测试**：对话循环、工具校验、错误码、LLM Provider（mock）、会话记忆裁剪。
- [ ] **补充 .NET 测试**：`AgentService`、`AgentProtocolClient`（行协议分包/乱序/错误）、配置绑定。
- [ ] **契约同步**：更新 `contracts/agent-protocol/jsonrpc.md`、`contracts/schemas/`、`docs/agent-protocol.md`；新增方法/错误码时同步 `docs/agent.md`。
- [ ] **日志与诊断**：Agent stderr 日志接入 .NET `ILogger`；记录 RPC 请求耗时与工具调用链路（sessionId）。
- [ ] **脚本更新**：`scripts/build-agent.ps1` / `scripts/dev.ps1` 确保 Agent 进程与 API 的启动顺序、环境变量（`TASKPILOT_API_URL`）一致。

## 相关但独立的待办（非 Agent 核心）

- [ ] EF Core Migration 替换 `EnsureCreated`（`docs/database.md`）
- [ ] 工作流定时任务（`TaskPilot.Domain/Workflows` 已有实体）
- [ ] 云效集成实现（`src/TaskPilot.Infrastructure/Integrations/Yunxiao/IYunxiaoClient.cs` 仅接口）
- [ ] WPF 任务列表/详情/项目视图接入真实 API（当前为骨架）
