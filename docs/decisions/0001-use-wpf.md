# ADR 0001: 使用 WPF 作为桌面界面

## 状态

已接受

## 背景

TaskPilot 是 Windows 桌面待办管理工具，需要本地运行、系统集成和离线可用。

## 决策

桌面客户端使用 WPF，并采用 MVVM 模式与 `CommunityToolkit.Mvvm`。

## 结果

- 与 .NET 后端同语言，模型与 DTO 复用方便。
- 后续需要时可通过 ASP.NET Core API 与 TypeScript Agent 解耦。
