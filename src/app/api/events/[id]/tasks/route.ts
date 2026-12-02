import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { taskCreateSchema } from "@/lib/validation";
import { serializeTask, taskInclude } from "@/lib/serializers";
import { sortTasks } from "@/lib/tasks";
import { logActivity } from "@/lib/activity";

export const GET = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await getEventAccess(id, user);

  const tasks = await prisma.task.findMany({
    where: { eventId: id },
    include: taskInclude,
  });

  return NextResponse.json({ tasks: sortTasks(tasks.map(serializeTask)) });
});

export const POST = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được tạo công việc");
  }

  const body = taskCreateSchema.parse(await readJson(req));
  const dueDate = parseDateOnly(body.dueDate, "Hạn chót") ?? null;

  if (body.assigneeId) {
    const member = await prisma.eventMember.findUnique({
      where: { eventId_userId: { eventId: id, userId: body.assigneeId } },
    });
    if (!member) {
      throw new ApiError(400, "Người được gán phải là thành viên của sự kiện");
    }
  }

  const task = await prisma.task.create({
    data: {
      eventId: id,
      title: body.title,
      description: body.description ?? null,
      status: body.status ?? "TODO",
      priority: body.priority ?? "MEDIUM",
      dueDate,
      assigneeId: body.assigneeId ?? null,
      createdById: user.id,
    },
    include: taskInclude,
  });

  await logActivity({
    eventId: id,
    userId: user.id,
    taskId: task.id,
    action: "TASK_CREATED",
    detail: `đã tạo công việc “${task.title}”`,
  });

  return NextResponse.json({ task: serializeTask(task) }, { status: 201 });
});
