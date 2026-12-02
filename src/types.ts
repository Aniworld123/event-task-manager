/**
 * Kiểu dữ liệu dùng chung cho cả server (API, RSC) và client.
 * Giá trị enum khớp với schema Prisma.
 */

export type GlobalRole = "ADMIN" | "MEMBER";
export type MemberRole = "MANAGER" | "MEMBER";
export type EventRole = MemberRole | "ADMIN";
export type EventStatus = "PLANNING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
}

export interface MemberItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  joinedAt: string;
}

export interface EventStats {
  total: number;
  todo: number;
  inProgress: number;
  review: number;
  done: number;
  overdue: number;
  progress: number;
}

export interface EventSummary {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  status: EventStatus;
  budget: number | null;
  color: string;
  createdAt: string;
  role: EventRole;
  memberCount: number;
  taskCount: number;
  doneCount: number;
  overdueCount: number;
  progress: number;
  members: { userId: string; name: string }[];
}

export interface EventDetail {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  status: EventStatus;
  budget: number | null;
  color: string;
  createdAt: string;
  role: EventRole;
  canManage: boolean;
  createdBy: { id: string; name: string } | null;
  members: MemberItem[];
  stats: EventStats;
}

export interface TaskItem {
  id: string;
  eventId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  assignee: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string } | null;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Công việc được gán cho tôi, kèm thông tin sự kiện (dùng ở bảng điều khiển). */
export interface MyTaskItem extends TaskItem {
  event: { id: string; name: string; color: string };
}

export interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

export type ActivityChangeType = "status" | "priority" | "assignee" | "unassign" | "due";

export interface ActivityChange {
  type: ActivityChangeType;
  value?: string;
}

/** Dữ liệu có cấu trúc của một mục nhật ký, dùng để dịch sang ngôn ngữ đang chọn. */
export interface ActivityMeta {
  eventName?: string;
  taskTitle?: string;
  userName?: string;
  role?: MemberRole;
  status?: EventStatus;
  changes?: ActivityChange[];
}

export interface ActivityItem {
  id: string;
  action: string;
  meta: ActivityMeta | null;
  /** Nội dung dạng văn bản của dữ liệu cũ (trước khi chuyển sang lưu có cấu trúc). */
  legacyText: string | null;
  createdAt: string;
  taskId: string | null;
  user: { id: string; name: string };
  event?: { id: string; name: string };
}

export interface UserItem {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
  createdAt: string;
  eventCount: number;
  taskCount: number;
}

export interface SimpleUser {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
}
