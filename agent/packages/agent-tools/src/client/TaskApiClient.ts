import type { CreateTaskInput, TaskDto } from "@taskpilot/agent-shared";

export interface TaskApiClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export class TaskApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: TaskApiClientOptions = {}) {
    this.baseUrl = (
      options.baseUrl ??
      process.env.TASKPILOT_API_URL ??
      "http://localhost:5261"
    ).replace(/\/$/, "");
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async listTasks(): Promise<TaskDto[]> {
    return this.request<TaskDto[]>("/api/tasks");
  }

  async createTask(input: CreateTaskInput): Promise<TaskDto> {
    return this.request<TaskDto>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async completeTask(taskId: string): Promise<TaskDto> {
    return this.request<TaskDto>(`/api/tasks/${taskId}/complete`, {
      method: "POST",
    });
  }

  async deleteTask(taskId: string): Promise<void> {
    await this.request<void>(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      ...init,
      headers,
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `TaskPilot API request failed (${response.status}): ${body}`,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }
}
