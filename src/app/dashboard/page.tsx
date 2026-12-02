import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { eventVisibilityWhere } from "@/lib/permissions";
import {
  activityInclude,
  eventSummaryInclude,
  serializeActivity,
  serializeEventSummary,
  serializeTask,
  taskInclude,
} from "@/lib/serializers";
import { sortTasks } from "@/lib/tasks";
import { sortEventsForDisplay } from "@/lib/events";
import AppShell from "@/components/AppShell";
import DashboardClient from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = { title: "Bảng điều khiển" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const visibility = eventVisibilityWhere(user);

  const [events, myTasks, activities] = await Promise.all([
    prisma.event.findMany({
      where: visibility,
      include: eventSummaryInclude,
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.task.findMany({
      where: {
        assigneeId: user.id,
        status: { not: "DONE" },
        event: visibility,
      },
      include: {
        ...taskInclude,
        event: { select: { id: true, name: true, color: true } },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.activity.findMany({
      where: { event: visibility },
      include: {
        ...activityInclude,
        event: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const serializedTasks = sortTasks(
    myTasks.map((task) => ({
      ...serializeTask(task),
      event: { id: task.event.id, name: task.event.name, color: task.event.color },
    }))
  );

  return (
    <AppShell user={user}>
      <DashboardClient
        user={user}
        events={sortEventsForDisplay(events.map((event) => serializeEventSummary(event, user)))}
        myTasks={serializedTasks}
        activities={activities.map(serializeActivity)}
      />
    </AppShell>
  );
}
