# ADR 0003: 使用 SQLite + EF Core

## 状态

已接受

## 背景

桌面待办工具需要本地存储、零外部服务依赖和简单备份。

## 决策

使用 SQLite 作为本地数据库，使用 EF Core 作为 ORM 和迁移工具。

## 结果

- 无需安装数据库服务。
- 数据文件可直接备份。
- 后续如需切换 PostgreSQL / SQL Server，可保留 Application 层不变。
