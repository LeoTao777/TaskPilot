# 项目结构依据（Project Structure Spec）

本文说明仓库（尤其是 `agent/` TypeScript workspace）为什么按当前方式分级、包与包的依赖规则、新代码应该放到哪里，以及后续演进的约束。

相关文档：[`docs/architecture.md`](../architecture.md)、[`docs/agent.md`](../agent.md)、[`docs/decisions/0002-use-typescript-agent.md`](../decisions/0002-use-typescript-agent.md)。

## 1. 总体原则

1. **依赖方向单一**：外层依赖内层，内层不依赖外层；契约（类型）最稳定，组合根最不稳定。
2. **按变化原因拆分**：模型/厂商会变、工具业务会变、传输协议会变、进程托管会变——分别隔离，避免一个改动引发连锁修改。
3. **进程边界优先于代码边界**：Agent 是独立进程（ADR 0002），业务规则与数据仍归 .NET 端；Agent 只通过本地 HTTP API 访问任务数据。
4. **组合根唯一**：只有最外层（`agent-cli`、`AgentHost`、Desktop）负责读取配置、实例化具体实现并接线；内层包只暴露能力与抽象。
5. **可测试性**：核心包可脱离网络/进程单测；跨包集成测试集中在 `agent/tests/`。

## 2. 仓库层（.NET 与进程）

```text
Domain ← Application ← Infrastructure ← Api
                     ↑
              Desktop / AgentHost（宿主/组合根）

Api ←(HTTP)← agent/* (TypeScript 进程)
```

| 层/目录 | 分级依据 | 约束 |
| --- | --- | --- |
| `src/TaskPilot.Domain` | 领域实体与规则，变化最慢 | 不引用任何项目；不含基础设施代码 |
| `src/TaskPilot.Application` | 用例契约、DTO、服务、仓储抽象 | 只依赖 Domain；定义接口而非实现 |
| `src/TaskPilot.Infrastructure` | EF Core、SQLite、仓储实现、Agent 进程管理 | 依赖 Application/Domain 并实现其接口 |
| `src/TaskPilot.Api` | 本地 HTTP 入口，供 Agent 与多端复用 | 组合 Application + Infrastructure |
| `src/TaskPilot.AgentHost` | 拉起 Agent 进程的薄宿主 | 不承载业务逻辑 |
| `src/TaskPilot.Desktop` | WPF/MVVM 界面与宿主 | 通过 Application/Infrastructure 访问能力 |
| `agent/` | 独立 TypeScript 进程 | 不直接访问 SQLite；只经 HTTP API 读写业务数据 |

这样分层的原因：对应 Clean Architecture 的“内层稳定、外层易变”，并对齐 ADR 0001（WPF 桌面）与 ADR 0002（TypeScript Agent 独立进程）。

## 3. Agent TypeScript workspace 分级

```text
agent/
├── packages/
│   ├── shared/      @taskpilot/agent-shared    契约与纯类型（最内层，零依赖）
│   ├── agent-core/  @taskpilot/agent-core      运行时机制与抽象
│   ├── agent-tools/ @taskpilot/agent-tools     具体业务工具与 API 客户端
│   └── agent-cli/   @taskpilot/agent-cli       组合根 + stdio JSON-RPC 入口
├── tests/           Vitest 跨包测试
└── tsconfig.base.json / vitest.config.ts / biome.json
```

依赖关系（与 `package.json` 的 `workspace:*` 一致）：

```text
agent-shared  ←  agent-core   ←┐
agent-shared  ←  agent-tools  ←┼──  agent-cli
agent-shared  ←────────────────┘
```

### 3.1 每个包的职责与“为什么单独成包”

| 包（目录） | 放什么 | 不放什么 | 单独成包的理由 |
| --- | --- | --- | --- |
| `@taskpilot/agent-shared`（`packages/shared`） | JSON-RPC 请求/响应/错误类型、`AgentTool`、`ToolContext`、任务 DTO/枚举联合类型 | 任何运行时逻辑、I/O、依赖 | 契约被 core / tools / cli / 未来宿主共同引用；独立后可以对齐 .NET 序列化约定并单独版本化，且保持零第三方依赖 |
| `@taskpilot/agent-core`（`packages/agent-core`） | `ToolRegistry`、`AgentRuntime`、`JsonRpcDispatcher`、`ConversationMemory`、`LlmProvider` 抽象与未来对话循环 | 具体业务工具（`task.*`）、具体厂商 LLM 实现、CLI 参数解析 | 运行时机制与业务解耦；抽象可被多种传输（stdio/HTTP/SignalR）和多种 Provider 复用；便于用假 Provider/假工具做单测 |
| `@taskpilot/agent-tools`（`packages/agent-tools`） | `TaskApiClient`、`task.*` 工具及其 `inputSchema`；未来 `project.*` / `workflow.*` 工具 | 工具分发/进程/协议逻辑；LLM 调用 | 业务能力按域聚合，新增一类工具只改这一包；对 core 保持“鸭子类型”兼容（只依赖 `shared` 的 `AgentTool`），避免 core 与业务互相依赖 |
| `@taskpilot/agent-cli`（`packages/agent-cli`） | `readline` / stdio 读写、环境变量与配置读取、实例化 client/registry/runtime/dispatcher、注册 RPC 方法 | 可复用的运行时逻辑与业务实现（应下沉到 core/tools） | 唯一的组合根；进程级 I/O 与生命周期只出现在这里；可被 `AgentHost`、Desktop 或其他宿主替换 |

### 3.2 关键依赖规则

1. `shared` 不依赖任何 workspace 包，也不引入 Node 专属 API（保持类型纯净，必要时仅用全局类型）。
2. `core` 只依赖 `shared`；**不得** import `agent-tools` 或 `agent-cli`；不得包含具体厂商 SDK（Provider 实现通过接口注入，避免 core 被 SDK 依赖绑死）。
3. `tools` 只依赖 `shared`；**不得** import `core` 或 `cli`；工具通过 `AgentTool` 接口形状接入，由 `cli` 注入给 `ToolRegistry`。
4. `cli` 可依赖其余三个包；负责读取 `TASKPILOT_API_URL` 等配置并完成接线；stdout 只输出协议 JSON，日志写 stderr。
5. 禁止循环依赖；同层包之间不互相引用。
6. 类型只从包入口（`src/index.ts`）导出；跨包引用走包名（`@taskpilot/agent-core`），包内引用使用 `.js` 后缀以适配 NodeNext。

### 3.3 目录内部约定

- 包内按“能力域”建子目录，而不是按文件类型平铺：例如 `agent-core/src/{llm,memory,protocol,runtime}`、`agent-tools/src/{client,tasks}`。
- 每个子目录用 `index.ts` 聚合导出，包入口 `src/index.ts` 统一 re-export。
- 工具实现一工具一文件（如 `tasks/createTask.ts`），并集中由 `tasks/index.ts` 的 `createTaskTools(client)` 装配，便于后续按工具白名单/权限过滤。
- 测试集中在 `agent/tests/*.test.ts`，通过 `vitest.config.ts` 的 alias 直接指向各包 `src`，用于覆盖跨包协作；不依赖先 build。

### 3.4 编译与工程配置依据

- `tsconfig.base.json` 统一 `NodeNext` + `strict` + 声明文件/映射，保证 ESM Node 运行与类型输出一致；各包只覆盖 `rootDir`/`outDir`。
- pnpm workspace（`pnpm-workspace.yaml` 匹配 `packages/*`）让每个包独立构建、独立声明依赖，同时用 `workspace:*` 锁定本地链接。
- 包均 `"private": true`、`"type": "module"`，通过 `dist/index.js` 暴露 ESM 入口与 `d.ts` 类型。
- Vitest 用源码 alias 是为了跨包测试时无需先 `pnpm build`，减少反馈环；发布/宿主运行仍使用 `dist`。

## 4. 新代码归属速查

| 要新增的内容 | 放到哪里 | 说明 |
| --- | --- | --- |
| 新的 RPC 方法/错误码/工具接口字段 | `packages/shared/src/contracts` | 先改契约，再改实现 |
| 对话循环、取消、步数限制、工具校验策略 | `packages/agent-core/src/runtime` | 机制层，不碰具体业务 |
| 新的 LLM Provider（OpenAI 兼容等） | 先在 `agent-core/src/llm/` 下实现；若引入重 SDK 或需要独立发布，再拆为 `packages/llm-*` 并让 `cli` 组合 | core 只保留接口 |
| 记忆裁剪、持久化适配接口 | `packages/agent-core/src/memory` | 具体存储由 C# 端或适配器负责 |
| 新的业务工具（如 `project.*`） | `packages/agent-tools/src/projects`，并在 `index.ts` 导出工厂 | 依赖 `shared`，不依赖 `core` |
| 新的传输方式（HTTP/WebSocket） | 优先复用 `agent-core` 的 dispatcher/runtime；进程入口放 `agent-cli` 或新包 | 避免把传输细节写进 core 的抽象 |
| 宿主进程管理/协议客户端 | `src/TaskPilot.Infrastructure/AgentRuntime` | 与 TS 侧只通过 JSON-RPC 契约耦合 |
| Agent 会话/消息/动作业务编排 | `src/TaskPilot.Application`（实现放其下或 Infrastructure） | 领域与持久化规则留在 .NET |

## 5. 演进约束（何时拆/合包）

- **新增一个业务域工具集**（任务之外的域）：优先在 `agent-tools/src/<domain>/` 增加模块；只有需要独立权限/独立构建产物时才拆新包。
- **新增 Provider**：接口留在 `agent-core`；实现可留在 `agent-core/src/llm/`，当依赖体积或发布节奏需要隔离时再拆包，由 `agent-cli` 注入。
- **新增协议能力**（notification/流式/取消）：类型进 `shared`，分发逻辑进 `agent-core/src/protocol`，stdio 事件输出进 `agent-cli`，C# 消费端在 `AgentProtocolClient`。
- **不要**为了“少一个包”把业务工具塞进 `agent-core`，也不要让 `agent-tools` 直接引用 `agent-core`；否则会破坏上面的依赖方向，导致 core 无法独立替换传输/Provider。
- 如果未来需要其他宿主（如纯 Web 服务）复用 Agent，可直接复用 `shared` + `core` + `tools`，只替换组合根。

## 6. 与现状的对应

- 本文描述的是**当前骨架已经遵循**的结构，以及后续应继续遵守的规则；尚未实现的部分见 [`docs/agent-todo.md`](../agent-todo.md)。
- 包名与目录名对应：`packages/shared` → `@taskpilot/agent-shared`，其余目录名与包名后缀一致。
