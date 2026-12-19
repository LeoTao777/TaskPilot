# ADR 0002: Agent 使用 TypeScript 编写

## 状态

已接受

## 背景

Agent 需要接入大模型、工具调用和 JSON-RPC 协议，生态以 TypeScript 为主。

## 决策

Agent Runtime 使用 TypeScript 和 pnpm workspace，作为独立进程运行。

## 结果

- Agent 与 WPF 解耦，通过本地 API 和 JSON-RPC 通信。
- Agent 不直接访问 SQLite，业务规则仍集中在 .NET 端。
