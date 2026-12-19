# TaskPilot

An AI-powered task management platform that unifies personal and project tasks, integrates with services like Alibaba Cloud DevOps (Yunxiao), and supports scheduled jobs and automated workflows.

当前仓库为项目初始骨架：**WPF 桌面端 + .NET 分层后端 + TypeScript Agent Runtime**。

## 技术栈

| 范围 | 技术 |
| --- | --- |
| 桌面端 | WPF、MVVM、CommunityToolkit.Mvvm |
| 后端 | ASP.NET Core Minimal API |
| 领域/应用层 | Clean Architecture 分层 |
| 持久化 | SQLite + EF Core 10 |
| Agent | TypeScript、pnpm workspace、JSON-RPC over stdio |
| 测试 | xUnit + Vitest |

## 目录结构

```text
TaskPilot/
├── src/
│   ├── TaskPilot.Domain/          领域实体与规则
│   ├── TaskPilot.Application/     用例契约、DTO、服务、仓储抽象
│   ├── TaskPilot.Infrastructure/  EF Core、SQLite、仓储、Agent 进程管理
│   ├── TaskPilot.Api/             本地 HTTP API
│   ├── TaskPilot.AgentHost/       启动 Agent CLI 的薄宿主
│   └── TaskPilot.Desktop/         WPF 界面
├── agent/
│   ├── packages/
│   │   ├── shared/                共享契约类型
│   │   ├── agent-core/            Runtime、工具注册、JSON-RPC
│   │   ├── agent-tools/           task.* 工具与 API 客户端
│   │   └── agent-cli/             stdio JSON-RPC 入口
│   └── tests/
├── tests/                         .NET 测试项目
├── contracts/                     OpenAPI、JSON Schema、Agent 协议
├── docs/                          架构、协议、数据库、spec 与 ADR
└── scripts/                       初始化、开发、构建脚本
```

## 快速开始

前置要求：

- .NET SDK 10
- Node.js 22+
- pnpm 10+

初始化：

```powershell
.\scripts\bootstrap.ps1
```

运行 API：

```powershell
dotnet run --project src/TaskPilot.Api --launch-profile http
```

运行 WPF 桌面端：

```powershell
dotnet run --project src/TaskPilot.Desktop
```

或同时启动 API 与桌面端：

```powershell
.\scripts\dev.ps1
```

运行 Agent CLI（JSON-RPC over stdio）：

```powershell
$env:TASKPILOT_API_URL = "http://localhost:5261"
node agent/packages/agent-cli/dist/index.js
```

## 常用命令

```powershell
dotnet build TaskPilot.sln
dotnet test TaskPilot.sln

pnpm --dir agent install
pnpm --dir agent build
pnpm --dir agent test
```

## 当前已打通

- Domain 实体与 EF Core 映射
- TaskService + SQLite 仓储
- `/api/tasks` 基础接口（列表、创建、完成、删除）
- WPF 主窗口骨架与 Agent 面板占位
- TypeScript Agent JSON-RPC 桥
- `task.list` / `task.create` / `task.complete` / `task.delete` 工具
- Agent 领域模型（会话/消息/动作）、仓储与进程启动管理器

## 后续阶段

1. WPF 任务列表、详情、项目视图接入真实 API / 本地服务
2. Agent 协议客户端、对话循环（大模型 Provider）与会话持久化
3. 工作流定时任务
4. 云效集成
5. EF Core Migration 替换 `EnsureCreated`

## 文档索引

- `docs/agent.md` — Agent 骨架与现有能力
- `docs/agent-todo.md` — Agent 开发 TODO
- `docs/agent-protocol.md` — Agent JSON-RPC 协议
- `docs/spec/project-structure.md` — 项目分层与包分级依据
- `docs/architecture.md` — 架构说明
- `docs/database.md` — 数据库说明
- `docs/decisions/` — 架构决策记录（ADR）
