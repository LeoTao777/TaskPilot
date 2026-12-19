# TaskPilot Agent JSON-RPC Protocol

The TypeScript agent process uses newline-delimited JSON-RPC 2.0 over stdio.

- stdin: one JSON-RPC request per line
- stdout: one JSON-RPC response per line
- stderr: diagnostics and logs only

## Transport bootstrap

```powershell
pnpm --dir agent build
$env:TASKPILOT_API_URL = "http://localhost:5261"
node agent/packages/agent-cli/dist/index.js
```

## Methods

| Method | Params | Result |
| --- | --- | --- |
| `agent.ping` | none | `{ "ok": true, "timestamp": "..." }` |
| `agent.tools.list` | none | `{ "name": "...", "description": "..." }[]` |
| `task.list` | none | `TaskDto[]` |
| `task.create` | `CreateTaskInput` | `TaskDto` |
| `task.complete` | `{ "taskId": "uuid" }` | `TaskDto` |
| `task.delete` | `{ "taskId": "uuid" }` | `{ "deleted": true }` |

## Current limitations

- Request/response only: no batch, no notifications (a request without `id` still gets a response).
- No server-initiated push or streaming events.
- No session context parameter yet (`ToolContext.sessionId` is reserved).
- No cancel method; business errors are reported as `-32603`.

Planned methods (`agent.chat`, `agent.cancel`) and the TODO plan are documented in `docs/agent-todo.md`.

## Error codes

| Code | Meaning |
| --- | --- |
| `-32700` | Parse error |
| `-32600` | Invalid Request |
| `-32601` | Method not found |
| `-32603` | Internal error |

## Example

Request:

```json
{"jsonrpc":"2.0","id":"1","method":"task.create","params":{"title":"整理需求文档","priority":"High"}}
```

Response:

```json
{"jsonrpc":"2.0","id":"1","result":{"id":"...","title":"整理需求文档","status":"Todo","priority":"High"}}
```
