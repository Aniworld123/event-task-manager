import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiRoute, parseDateOnly, readJson } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { eventVisibilityWhere } from "@/lib/permissions";
import { eventCreateSchema } from "@/lib/validation";
import { eventSummaryInclude, serializeEventSummary } from "@/lib/serializers";
import { sortEventsForDisplay } from "@/lib/events";
import { DEFAULT_EVENT_COLOR } from "@/lib/constants";

export const GET = apiRoute(async () => {
  const user = await requireUser();

  const events = await prisma.event.findMany({
    where: eventVisibilityWhere(user),
    include: eventSummaryInclude,
  });

  return NextResponse.json({
    events: sortEventsForDisplay(events.map((e) => serializeEventSummary(e, user))),
  });
});

export const POST = apiRoute(async (req) => {
  const user = await requireUser();
  const body = eventCreateSchema.parse(await readJson(req));

  const startDate = parseDateOnly(body.startDate, "error.invalidStartDate") ?? null;
  const endDate = parseDateOnly(body.endDate, "error.invalidEndDate") ?? null;
  if (startDate && endDate && endDate < startDate) {
    throw new ApiError(400, "error.endBeforeStart");
  }

  const created = await prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        name: body.name,
        description: body.description ?? null,
        location: body.location ?? null,
        startDate,
        endDate,
        status: body.status ?? "PLANNING",
        budget: body.budget ?? null,
        color: body.color ?? DEFAULT_EVENT_COLOR,
        createdById: user.id,
        // Người tạo sự kiện tự động là quản lý của sự kiện đó.
        members: { create: { userId: user.id, role: "MANAGER" } },
      },
    });

    await tx.activity.create({
      data: {
        eventId: event.id,
        userId: user.id,
        action: "EVENT_CREATED",
        meta: JSON.stringify({ eventName: event.name }),
      },
    });

    return event;
  });

  const event = await prisma.event.findUniqueOrThrow({
    where: { id: created.id },
    include: eventSummaryInclude,
  });

  return NextResponse.json({ event: serializeEventSummary(event, user) }, { status: 201 });
});
