import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { memberUpdateSchema } from "@/lib/validation";
import { userBriefSelect } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
import { MEMBER_ROLE_LABEL } from "@/lib/constants";
import type { MemberRole } from "@/types";

export const PATCH = apiRoute<{ id: string; userId: string }>(async (req, { params }) => {
  const { id, userId } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được phân quyền thành viên");
  }

  const body = memberUpdateSchema.parse(await readJson(req));

  const member = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId: id, userId } },
    include: { user: { select: userBriefSelect } },
  });
  if (!member) throw new ApiError(404, "Người dùng không phải thành viên của sự kiện");

  if (member.role === "MANAGER" && body.role === "MEMBER") {
    const managerCount = await prisma.eventMember.count({
      where: { eventId: id, role: "MANAGER" },
    });
    if (managerCount <= 1) {
      throw new ApiError(400, "Sự kiện phải có ít nhất một quản lý");
    }
  }

  const updated = await prisma.eventMember.update({
    where: { id: member.id },
    data: { role: body.role },
    include: { user: { select: userBriefSelect } },
  });

  await logActivity({
    eventId: id,
    userId: user.id,
    action: "MEMBER_ROLE_CHANGED",
    detail: `đã đổi vai trò của ${member.user.name} thành ${MEMBER_ROLE_LABEL[body.role]}`,
  });

  return NextResponse.json({
    member: {
      id: updated.id,
      userId: updated.userId,
      name: updated.user.name,
      email: updated.user.email,
      role: updated.role as MemberRole,
      joinedAt: updated.createdAt.toISOString(),
    },
  });
});

export const DELETE = apiRoute<{ id: string; userId: string }>(async (_req, { params }) => {
  const { id, userId } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được xóa thành viên");
  }

  const member = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId: id, userId } },
    include: { user: { select: { name: true } } },
  });
  if (!member) throw new ApiError(404, "Người dùng không phải thành viên của sự kiện");

  if (member.role === "MANAGER") {
    const managerCount = await prisma.eventMember.count({
      where: { eventId: id, role: "MANAGER" },
    });
    if (managerCount <= 1) {
      throw new ApiError(400, "Không thể xóa quản lý duy nhất của sự kiện");
    }
  }

  await prisma.$transaction([
    // Bỏ gán các công việc của thành viên bị xóa trong sự kiện này.
    prisma.task.updateMany({
      where: { eventId: id, assigneeId: userId },
      data: { assigneeId: null },
    }),
    prisma.eventMember.delete({ where: { id: member.id } }),
  ]);

  await logActivity({
    eventId: id,
    userId: user.id,
    action: "MEMBER_REMOVED",
    detail: `đã xóa ${member.user.name} khỏi sự kiện`,
  });

  return NextResponse.json({ ok: true });
});
