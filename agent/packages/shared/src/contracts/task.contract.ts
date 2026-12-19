export type TaskStatus = "Todo" | "InProgress" | "Done" | "Cancelled";

export type TaskPriority = "Low" | "Normal" | "High" | "Urgent";

export interface TaskDto {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt?: string | null;
  projectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  dueAt?: string | null;
  projectId?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  dueAt?: string | null;
  status?: TaskStatus;
  projectId?: string | null;
}
