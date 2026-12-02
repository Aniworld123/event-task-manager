import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute } from "@/lib/api-server";
import { requireUser } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { activityInclude, serializeActivity } from "@/lib/serializers";

export const GET = apiRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  await getEventAccess(id, user);

  const activities = await prisma.activity.findMany({
    where: { eventId: id },
    include: activityInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ activities: activities.map(serializeActivity) });
});
