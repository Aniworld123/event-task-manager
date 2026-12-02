import type { EventStats, TaskItem, TaskPriority, TaskStatus } from "@/types";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function dueTime(task: TaskItem): number {
  if (!task.dueDate) return Number.MAX_SAFE_INTEGER;
  const t = new Date(task.dueDate).getTime();
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
}

/** Sắp xếp: hạn chót gần nhất trước, việc chưa có hạn nằm cuối, sau đó tới độ ưu tiên. */
export function sortTasks<T extends TaskItem>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => {
    const diff = dueTime(a) - dueTime(b);
    if (diff !== 0) return diff;
    return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  });
}

function todayUtc(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Thống kê tiến độ từ danh sách công việc (dùng được ở cả server và client). */
export function computeStats(
  tasks: { status: TaskStatus; dueDate: string | Date | null }[]
): EventStats {
  const today = todayUtc();

  const stats: EventStats = {
    total: tasks.length,
    todo: 0,
    inProgress: 0,
    review: 0,
    done: 0,
    overdue: 0,
    progress: 0,
  };

  for (const t of tasks) {
    if (t.status === "TODO") stats.todo += 1;
    else if (t.status === "IN_PROGRESS") stats.inProgress += 1;
    else if (t.status === "REVIEW") stats.review += 1;
    else if (t.status === "DONE") stats.done += 1;

    if (t.status !== "DONE" && t.dueDate) {
      const due = new Date(t.dueDate).getTime();
      if (!Number.isNaN(due) && due < today) stats.overdue += 1;
    }
  }

  stats.progress = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  return stats;
}
