import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { eventUpdateSchema } from "@/lib/validation";
import { eventDetailInclude, serializeEventDetail } from "@/lib/serializers";
import { logActivity } from "@/lib/activity";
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
    throw new ApiError(403, "error.onlyManagerEditEvent");
  }

  const body = eventUpdateSchema.parse(await readJson(req));
  const current = await prisma.event.findUniqueOrThrow({ where: { id } });

  const startDate = parseDateOnly(body.startDate, "error.invalidStartDate");
  const endDate = parseDateOnly(body.endDate, "error.invalidEndDate");
  const nextStart = startDate === undefined ? current.startDate : startDate;
  const nextEnd = endDate === undefined ? current.endDate : endDate;

  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw new ApiError(400, "error.endBeforeStart");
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
      meta: { status: body.status as EventStatus },
    });
  } else if (
    body.name !== undefined ||
    body.location !== undefined ||
    startDate !== undefined ||
    endDate !== undefined
  ) {
    await logActivity({
      eventId: id,
      userId: user.id,
      action: "EVENT_UPDATED",
    });
  }

  return NextResponse.json({ event: serializeEventDetail(updated, access) });
});

export const DELETE = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const access = await getEventAccess(id, user);

  if (!access.canManage) {
    throw new ApiError(403, "error.onlyManagerDeleteEvent");
  }

  await prisma.event.delete({ where: { id } });

  return NextResponse.json({ ok: true });
});
