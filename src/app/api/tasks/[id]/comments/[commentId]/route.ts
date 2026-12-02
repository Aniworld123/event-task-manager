import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";

export const DELETE = apiRoute<{ id: string; commentId: string }>(async (_req, { params }) => {
  const { id, commentId } = await params;
  const user = await requireUser();

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: { task: { select: { eventId: true } } },
  });
  if (!comment || comment.taskId !== id) {
    throw new ApiError(404, "Không tìm thấy bình luận");
  }

  const access = await getEventAccess(comment.task.eventId, user);
  if (comment.userId !== user.id && !access.canManage) {
    throw new ApiError(403, "Bạn chỉ được xóa bình luận của mình");
  }

  await prisma.comment.delete({ where: { id: commentId } });

  return NextResponse.json({ ok: true });
});
