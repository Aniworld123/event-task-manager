import type {
  EventRole,
  EventStatus,
  GlobalRole,
  MemberRole,
  TaskPriority,
  TaskStatus,
} from "@/types";

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  PLANNING: "Lên kế hoạch",
  ACTIVE: "Đang diễn ra",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

export const EVENT_STATUS_STYLE: Record<EventStatus, string> = {
  PLANNING: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
  COMPLETED: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
};

export const EVENT_STATUS_OPTIONS = (Object.keys(EVENT_STATUS_LABEL) as EventStatus[]).map(
  (value) => ({ value, label: EVENT_STATUS_LABEL[value] })
);

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: "Cần làm",
  IN_PROGRESS: "Đang làm",
  REVIEW: "Chờ duyệt",
  DONE: "Hoàn thành",
};

export const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  TODO: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",
  REVIEW: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
  DONE: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
};

export const TASK_STATUS_DOT: Record<TaskStatus, string> = {
  TODO: "bg-slate-400",
  IN_PROGRESS: "bg-blue-500",
  REVIEW: "bg-amber-500",
  DONE: "bg-emerald-500",
};

export const TASK_STATUS_ORDER: TaskStatus[] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];

export const TASK_STATUS_OPTIONS = TASK_STATUS_ORDER.map((value) => ({
  value,
  label: TASK_STATUS_LABEL[value],
}));

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
  URGENT: "Khẩn cấp",
};

export const TASK_PRIORITY_STYLE: Record<TaskPriority, string> = {
  LOW: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  MEDIUM: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
  HIGH: "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200",
  URGENT: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
};

export const TASK_PRIORITY_ORDER: TaskPriority[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];

export const TASK_PRIORITY_OPTIONS = (Object.keys(TASK_PRIORITY_LABEL) as TaskPriority[]).map(
  (value) => ({ value, label: TASK_PRIORITY_LABEL[value] })
);

export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = {
  MANAGER: "Quản lý",
  MEMBER: "Thành viên",
};

export const EVENT_ROLE_LABEL: Record<EventRole, string> = {
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý",
  MEMBER: "Thành viên",
};

export const GLOBAL_ROLE_LABEL: Record<GlobalRole, string> = {
  ADMIN: "Quản trị viên",
  MEMBER: "Thành viên",
};

export const EVENT_COLORS = [
  "#4f46e5",
  "#2563eb",
  "#0891b2",
  "#16a34a",
  "#ea580c",
  "#db2777",
  "#7c3aed",
];
