import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { taskMemberUpdateSchema, taskUpdateSchema } from "@/lib/validation";
import { serializeComment, serializeTask, taskInclude, userBriefSelect } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
import { TASK_PRIORITY_LABEL, TASK_STATUS_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { TaskPriority, TaskStatus } from "@/types";

async function getTaskOrThrow(id: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new ApiError(404, "Không tìm thấy công việc");
  return task;
}

export const GET = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      ...taskInclude,
      comments: {
        include: { user: { select: userBriefSelect } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!task) throw new ApiError(404, "Không tìm thấy công việc");

  await getEventAccess(task.eventId, user);

  return NextResponse.json({
    task: serializeTask(task),
    comments: task.comments.map(serializeComment),
  });
});

export const PATCH = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const task = await getTaskOrThrow(id);
  const access = await getEventAccess(task.eventId, user);

  const data: Prisma.TaskUncheckedUpdateInput = {};

  if (!access.canManage) {
    // Thành viên chỉ được đổi trạng thái của công việc được gán cho chính mình.
    if (task.assigneeId !== user.id) {
      throw new ApiError(403, "Bạn chỉ được cập nhật công việc được gán cho mình");
    }
    const body = taskMemberUpdateSchema.parse(await readJson(req));
    data.status = body.status;
  } else {
    const body = taskUpdateSchema.parse(await readJson(req));

    if (body.assigneeId) {
      const member = await prisma.eventMember.findUnique({
        where: { eventId_userId: { eventId: task.eventId, userId: body.assigneeId } },
      });
      if (!member) {
        throw new ApiError(400, "Người được gán phải là thành viên của sự kiện");
      }
    }

    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.status !== undefined) data.status = body.status;
    if (body.priority !== undefined) data.priority = body.priority;
    if (body.dueDate !== undefined) data.dueDate = parseDateOnly(body.dueDate, "Hạn chót") ?? null;
    if (body.assigneeId !== undefined) data.assigneeId = body.assigneeId;
  }

  const updated = await prisma.task.update({
    where: { id },
    data,
    include: taskInclude,
  });

  const changes: string[] = [];
  if (data.status !== undefined && data.status !== task.status) {
    changes.push(`trạng thái → ${TASK_STATUS_LABEL[updated.status as TaskStatus]}`);
  }
  if (data.priority !== undefined && data.priority !== task.priority) {
    changes.push(`độ ưu tiên → ${TASK_PRIORITY_LABEL[updated.priority as TaskPriority]}`);
  }
  if (data.assigneeId !== undefined && data.assigneeId !== task.assigneeId) {
    changes.push(updated.assignee ? `gán cho ${updated.assignee.name}` : "bỏ gán người phụ trách");
  }
  if (data.dueDate !== undefined) {
    const before = task.dueDate?.getTime() ?? null;
    const after = updated.dueDate?.getTime() ?? null;
    if (before !== after) {
      changes.push(`hạn chót → ${formatDate(updated.dueDate ? updated.dueDate.toISOString() : null)}`);
    }
  }

  if (changes.length > 0) {
    await logActivity({
      eventId: task.eventId,
      userId: user.id,
      taskId: id,
      action: "TASK_UPDATED",
      detail: `đã cập nhật “${updated.title}”: ${changes.join(", ")}`,
    });
  }

  return NextResponse.json({ task: serializeTask(updated) });
});

export const DELETE = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const task = await getTaskOrThrow(id);
  const access = await getEventAccess(task.eventId, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được xóa công việc");
  }

  await prisma.task.delete({ where: { id } });

  await logActivity({
    eventId: task.eventId,
    userId: user.id,
    action: "TASK_DELETED",
    detail: `đã xóa công việc “${task.title}”`,
  });

  return NextResponse.json({ ok: true });
});
