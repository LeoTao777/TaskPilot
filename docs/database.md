# 数据库说明

## 技术栈

- SQLite
- EF Core 10
- 默认数据库文件：`src/TaskPilot.Api/taskpilot.db`（API 工作目录下）

后续建议将桌面端数据库路径统一到：

```text
%LOCALAPPDATA%\TaskPilot\taskpilot.db
```

## 核心表

| 表名 | 说明 |
| --- | --- |
| `Tasks` | 待办任务 |
| `Projects` | 项目 |
| `Tags` | 标签 |
| `AgentSessions` | Agent 会话 |
| `AgentMessages` | Agent 消息 |
| `AgentActions` | Agent 工具调用记录 |
| `Workflows` | 自动化工作流 |
| `WorkflowSteps` | 工作流步骤 |
| `IntegrationConfigs` | 外部集成配置（如云效） |

## 迁移

当前开发环境使用 `EnsureCreated` 快速初始化骨架。

进入正式开发后改用 EF Core Migration：

```powershell
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate --project src/TaskPilot.Infrastructure --startup-project src/TaskPilot.Api
dotnet ef database update --project src/TaskPilot.Infrastructure --startup-project src/TaskPilot.Api
```
