import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { eventUpdateSchema } from "@/lib/validation";
import { eventDetailInclude, serializeEventDetail } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
import { EVENT_STATUS_LABEL } from "@/lib/constants";
import type { EventStatus } from "@/types";

export const GET = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  const event = await prisma.event.findUniqueOrThrow({
    where: { id },
    include: eventDetailInclude,
  });

  return NextResponse.json({ event: serializeEventDetail(event, access) });
});

export const PATCH = apiRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được chỉnh sửa thông tin sự kiện");
  }

  const body = eventUpdateSchema.parse(await readJson(req));
  const current = await prisma.event.findUniqueOrThrow({ where: { id } });

  const startDate = parseDateOnly(body.startDate, "Ngày bắt đầu");
  const endDate = parseDateOnly(body.endDate, "Ngày kết thúc");
  const nextStart = startDate === undefined ? current.startDate : startDate;
  const nextEnd = endDate === undefined ? current.endDate : endDate;

  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw new ApiError(400, "Ngày kết thúc phải sau ngày bắt đầu");
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.location !== undefined ? { location: body.location } : {}),
      ...(startDate !== undefined ? { startDate } : {}),
      ...(endDate !== undefined ? { endDate } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.budget !== undefined ? { budget: body.budget } : {}),
      ...(body.color !== undefined ? { color: body.color } : {}),
    },
    include: eventDetailInclude,
  });

  if (body.status && body.status !== current.status) {
    await logActivity({
      eventId: id,
      userId: user.id,
      action: "EVENT_STATUS_CHANGED",
      detail: `đã đổi trạng thái sự kiện sang “${EVENT_STATUS_LABEL[body.status as EventStatus]}”`,
    });
  } else if (body.name !== undefined || body.location !== undefined || startDate !== undefined || endDate !== undefined) {
    await logActivity({
      eventId: id,
      userId: user.id,
      action: "EVENT_UPDATED",
      detail: "đã cập nhật thông tin sự kiện",
    });
  }

  return NextResponse.json({ event: serializeEventDetail(updated, access) });
});

export const DELETE = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "Chỉ quản lý sự kiện mới được xóa sự kiện");
  }

  await prisma.event.delete({ where: { id } });

  return NextResponse.json({ ok: true });
});
