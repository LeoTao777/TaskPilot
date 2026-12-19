export type ConversationRole = "system" | "user" | "assistant" | "tool";

export interface ConversationEntry {
  role: ConversationRole;
  content: string;
  createdAt: string;
}

export class ConversationMemory {
  private readonly entries: ConversationEntry[] = [];

  add(role: ConversationRole, content: string): ConversationEntry {
    const entry: ConversationEntry = {
      role,
      content,
      createdAt: new Date().toISOString(),
    };

    this.entries.push(entry);
    return entry;
  }

  getAll(): readonly ConversationEntry[] {
    return this.entries;
  }

  clear(): void {
    this.entries.length = 0;
  }
}
