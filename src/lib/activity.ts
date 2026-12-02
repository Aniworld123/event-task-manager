import { prisma } from "@/lib/prisma";

export type ActivityAction =
  | "EVENT_CREATED"
  | "EVENT_UPDATED"
  | "EVENT_STATUS_CHANGED"
  | "EVENT_DELETED"
  | "TASK_CREATED"
  | "TASK_UPDATED"
  | "TASK_DELETED"
  | "COMMENT_ADDED"
  | "MEMBER_ADDED"
  | "MEMBER_ROLE_CHANGED"
  | "MEMBER_REMOVED";

/** Ghi nhật ký hoạt động cho sự kiện. `detail` là cụm động từ, ví dụ: `đã tạo công việc “X”`. */
export async function logActivity(params: {
  eventId: string;
  userId: string;
  action: ActivityAction;
  detail?: string;
  taskId?: string | null;
}): Promise<void> {
  await prisma.activity.create({
    data: {
      eventId: params.eventId,
      userId: params.userId,
      action: params.action,
      detail: params.detail ?? null,
      taskId: params.taskId ?? null,
    },
  });
}
