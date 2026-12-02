import type { Prisma } from "@prisma/client";
import type {
  ActivityItem,
  ActivityMeta,
  CommentItem,
  EventDetail,
  EventRole,
  EventStatus,
  EventSummary,
  GlobalRole,
  MemberRole,
  SessionUser,
  TaskItem,
  TaskPriority,
  TaskStatus,
  UserItem,
} from "@/types";
import type { EventAccess } from "@/lib/permissions";
import { computeStats } from "@/lib/tasks";

export const userBriefSelect = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect;

export const taskInclude = {
  assignee: { select: userBriefSelect },
  createdBy: { select: { id: true, name: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

export const eventSummaryInclude = {
  members: { include: { user: { select: userBriefSelect } } },
  tasks: { select: { id: true, status: true, dueDate: true } },
} satisfies Prisma.EventInclude;

export type EventWithSummary = Prisma.EventGetPayload<{ include: typeof eventSummaryInclude }>;

export const eventDetailInclude = {
  createdBy: { select: { id: true, name: true } },
  members: {
    include: { user: { select: userBriefSelect } },
    orderBy: { createdAt: "asc" },
  },
  tasks: { select: { id: true, status: true, dueDate: true } },
} satisfies Prisma.EventInclude;

export type EventWithDetail = Prisma.EventGetPayload<{ include: typeof eventDetailInclude }>;

export const activityInclude = {
  user: { select: { id: true, name: true } },
} satisfies Prisma.ActivityInclude;

export type ActivityWithUser = Prisma.ActivityGetPayload<{ include: typeof activityInclude }>;

export const userWithCountsSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  _count: { select: { memberships: true, assignedTasks: true } },
} satisfies Prisma.UserSelect;

export type UserWithCounts = Prisma.UserGetPayload<{ select: typeof userWithCountsSelect }>;

function iso(date: Date | null): string | null {
  return date ? date.toISOString() : null;
}

export function serializeTask(task: TaskWithRelations): TaskItem {
  return {
    id: task.id,
    eventId: task.eventId,
    title: task.title,
    description: task.description,
    status: task.status as TaskStatus,
    priority: task.priority as TaskPriority,
    dueDate: iso(task.dueDate),
    assigneeId: task.assigneeId,
    assignee: task.assignee
      ? { id: task.assignee.id, name: task.assignee.name, email: task.assignee.email }
      : null,
    createdBy: task.createdBy ? { id: task.createdBy.id, name: task.createdBy.name } : null,
    commentCount: task._count.comments,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function serializeEventSummary(event: EventWithSummary, user: SessionUser): EventSummary {
  const membership = event.members.find((m) => m.userId === user.id);
  const role: EventRole =
    user.role === "ADMIN" ? "ADMIN" : ((membership?.role as MemberRole | undefined) ?? "MEMBER");
  const stats = computeStats(event.tasks);

  return {
    id: event.id,
    name: event.name,
    description: event.description,
    location: event.location,
    startDate: iso(event.startDate),
    endDate: iso(event.endDate),
    status: event.status as EventStatus,
    budget: event.budget,
    color: event.color,
    createdAt: event.createdAt.toISOString(),
    role,
    memberCount: event.members.length,
    taskCount: stats.total,
    doneCount: stats.done,
    overdueCount: stats.overdue,
    progress: stats.progress,
    members: event.members.map((m) => ({ userId: m.userId, name: m.user.name })),
  };
}

export function serializeEventDetail(event: EventWithDetail, access: EventAccess): EventDetail {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    location: event.location,
    startDate: iso(event.startDate),
    endDate: iso(event.endDate),
    status: event.status as EventStatus,
    budget: event.budget,
    color: event.color,
    createdAt: event.createdAt.toISOString(),
    role: access.role,
    canManage: access.canManage,
    createdBy: event.createdBy ? { id: event.createdBy.id, name: event.createdBy.name } : null,
    members: event.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role as MemberRole,
      joinedAt: m.createdAt.toISOString(),
    })),
    stats: computeStats(event.tasks),
  };
}

export function serializeComment(comment: {
  id: string;
  content: string;
  createdAt: Date;
  user: { id: string; name: string; email: string };
}): CommentItem {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    user: { id: comment.user.id, name: comment.user.name, email: comment.user.email },
  };
}

export function serializeActivity(
  activity: ActivityWithUser & { event?: { id: string; name: string } | null }
): ActivityItem {
  let meta: ActivityMeta | null = null;
  let legacyText: string | null = null;

  if (activity.meta) {
    try {
      const parsed: unknown = JSON.parse(activity.meta);
      if (parsed && typeof parsed === "object") {
        meta = parsed as ActivityMeta;
      } else {
        legacyText = activity.meta;
      }
    } catch {
      // Dữ liệu cũ lưu dạng văn bản thuần.
      legacyText = activity.meta;
    }
  }

  return {
    id: activity.id,
    action: activity.action,
    meta,
    legacyText,
    createdAt: activity.createdAt.toISOString(),
    taskId: activity.taskId,
    user: { id: activity.user.id, name: activity.user.name },
    ...(activity.event ? { event: { id: activity.event.id, name: activity.event.name } } : {}),
  };
}

export function serializeUser(user: UserWithCounts): UserItem {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as GlobalRole,
    createdAt: user.createdAt.toISOString(),
    eventCount: user._count.memberships,
    taskCount: user._count.assignedTasks,
  };
}
