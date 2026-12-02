import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { commentCreateSchema } from "@/lib/validation";
import { serializeComment, userBriefSelect } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";

export const POST = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();

  const task = await prisma.task.findUnique({
    where: { id },
    select: { id: true, eventId: true, title: true },
  });
  if (!task) throw new ApiError(404, "error.taskNotFound");

  await getEventAccess(task.eventId, user);

  const body = commentCreateSchema.parse(await readJson(req));

  const comment = await prisma.comment.create({
    data: { taskId: id, userId: user.id, content: body.content },
    include: { user: { select: userBriefSelect } },
  });

  await logActivity({
    eventId: task.eventId,
    userId: user.id,
    taskId: id,
    action: "COMMENT_ADDED",
    meta: { taskTitle: task.title },
  });

  return NextResponse.json({ comment: serializeComment(comment) }, { status: 201 });
});
