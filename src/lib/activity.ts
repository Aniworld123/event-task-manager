import { prisma } from "@/lib/prisma";
import type { ActivityMeta } from "@/types";

export type ActivityAction =
  | "EVENT_CREATED"
  | "EVENT_UPDATED"
  | "EVENT_STATUS_CHANGED"
  | "TASK_CREATED"
  | "TASK_UPDATED"
  | "TASK_DELETED"
  | "COMMENT_ADDED"
  | "MEMBER_ADDED"
  | "MEMBER_ROLE_CHANGED"
  | "MEMBER_REMOVED";

/**
 * Ghi nhật ký hoạt động cho sự kiện. `meta` chứa dữ liệu có cấu trúc (tên sự kiện,
 * tên công việc, các thay đổi...) để giao diện dịch sang ngôn ngữ đang chọn.
 */
export async function logActivity(params: {
  eventId: string;
  userId: string;
  action: ActivityAction;
  meta?: ActivityMeta;
  taskId?: string | null;
}): Promise<void> {
  await prisma.activity.create({
    data: {
      eventId: params.eventId,
      userId: params.userId,
      action: params.action,
      meta: params.meta ? JSON.stringify(params.meta) : null,
      taskId: params.taskId ?? null,
    },
  });
}
