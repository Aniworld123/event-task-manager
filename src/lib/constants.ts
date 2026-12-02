import type { EventStatus, TaskPriority, TaskStatus } from "@/types";

/**
 * Chỉ chứa giá trị và màu sắc. Nhãn hiển thị được lấy từ từ điển song ngữ
 * (`eventStatus.*`, `taskStatus.*`, `priority.*`, `role.*`).
 */

export const EVENT_STATUS_VALUES: EventStatus[] = [
  "PLANNING",
  "ACTIVE",
  "COMPLETED",
  "CANCELLED",
];

export const EVENT_STATUS_STYLE: Record<EventStatus, string> = {
  PLANNING: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  ACTIVE: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
};

export const TASK_STATUS_ORDER: TaskStatus[] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];

export const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  TODO: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  IN_PROGRESS: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",
  REVIEW: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  DONE: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
};

export const TASK_STATUS_DOT: Record<TaskStatus, string> = {
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-orange-500",
  REVIEW: "bg-amber-500",
  DONE: "bg-emerald-500",
};

export const TASK_PRIORITY_VALUES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export const TASK_PRIORITY_STYLE: Record<TaskPriority, string> = {
  LOW: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  MEDIUM: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
  HIGH: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",
  URGENT: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
};

export const DEFAULT_EVENT_COLOR = "#ea580c";

export const EVENT_COLORS = [
  DEFAULT_EVENT_COLOR,
  "#f59e0b",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#db2777",
];
