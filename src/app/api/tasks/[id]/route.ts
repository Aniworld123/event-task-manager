import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { taskMemberUpdateSchema, taskUpdateSchema } from "@/lib/validation";
import { serializeComment, serializeTask, taskInclude, userBriefSelect } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
import type { ActivityChange } from "@/types";

async function getTaskOrThrow(id: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new ApiError(404, "error.taskNotFound");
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
  if (!task) throw new ApiError(404, "error.taskNotFound");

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
      throw new ApiError(403, "error.onlyOwnTasks");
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
        throw new ApiError(400, "error.assigneeNotMember");
      }
    }

    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.status !== undefined) data.status = body.status;
    if (body.priority !== undefined) data.priority = body.priority;
    if (body.dueDate !== undefined) data.dueDate = parseDateOnly(body.dueDate, "error.invalidDueDate") ?? null;
    if (body.assigneeId !== undefined) data.assigneeId = body.assigneeId;
  }

  const updated = await prisma.task.update({
    where: { id },
    data,
    include: taskInclude,
  });

  // Ghi lại các thay đổi dưới dạng có cấu trúc để giao diện dịch sang ngôn ngữ đang chọn.
  const changes: ActivityChange[] = [];
  if (data.status !== undefined && data.status !== task.status) {
    changes.push({ type: "status", value: updated.status });
  }
  if (data.priority !== undefined && data.priority !== task.priority) {
    changes.push({ type: "priority", value: updated.priority });
  }
  if (data.assigneeId !== undefined && data.assigneeId !== task.assigneeId) {
    changes.push(
      updated.assignee ? { type: "assignee", value: updated.assignee.name } : { type: "unassign" }
    );
  }
  if (data.dueDate !== undefined) {
    const before = task.dueDate?.getTime() ?? null;
    const after = updated.dueDate?.getTime() ?? null;
    if (before !== after) {
      changes.push({ type: "due", value: updated.dueDate ? updated.dueDate.toISOString() : "" });
    }
  }

  if (changes.length > 0) {
    await logActivity({
      eventId: task.eventId,
      userId: user.id,
      taskId: id,
      action: "TASK_UPDATED",
      meta: { taskTitle: updated.title, changes },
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
    throw new ApiError(403, "error.onlyManagerDeleteTask");
  }

  await prisma.task.delete({ where: { id } });

  await logActivity({
    eventId: task.eventId,
    userId: user.id,
    action: "TASK_DELETED",
    meta: { taskTitle: task.title },
  });

  return NextResponse.json({ ok: true });
});
