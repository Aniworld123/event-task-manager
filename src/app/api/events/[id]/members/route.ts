import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { memberAddSchema } from "@/lib/validation";
import { userBriefSelect } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
import type { MemberRole } from "@/types";

export const GET = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await getEventAccess(id, user);

  const members = await prisma.eventMember.findMany({
    where: { eventId: id },
    include: { user: { select: userBriefSelect } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      role: m.role as MemberRole,
      joinedAt: m.createdAt.toISOString(),
    })),
  });
});

export const POST = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "error.onlyManagerAddMember");
  }

  const body = memberAddSchema.parse(await readJson(req));

  const target = await prisma.user.findUnique({
    where: { id: body.userId },
    select: { id: true, name: true },
  });
  if (!target) throw new ApiError(404, "error.userNotFound");

  const existing = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId: id, userId: body.userId } },
  });
  if (existing) {
    throw new ApiError(409, "error.alreadyMember");
  }

  const member = await prisma.eventMember.create({
    data: { eventId: id, userId: body.userId, role: body.role },
    include: { user: { select: userBriefSelect } },
  });

  await logActivity({
    eventId: id,
    userId: user.id,
    action: "MEMBER_ADDED",
    meta: { userName: target.name, role: body.role },
  });

  return NextResponse.json(
    {
      member: {
        id: member.id,
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        role: member.role as MemberRole,
        joinedAt: member.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
});
