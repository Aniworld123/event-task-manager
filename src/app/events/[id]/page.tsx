import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getEventAccess, type EventAccess } from "@/lib/permissions";
import {
  activityInclude,
  eventDetailInclude,
  serializeActivity,
  serializeEventDetail,
  serializeTask,
  taskInclude,
  userWithCountsSelect,
} from "@/lib/serializers";
import { sortTasks } from "@/lib/tasks";
import { getLocale } from "@/lib/i18n-server";
import { translate } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import EventDetailClient from "@/components/events/EventDetailClient";
import { btnSecondary } from "@/components/ui/styles";
import type { GlobalRole } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const [event, locale] = await Promise.all([
    prisma.event.findUnique({ where: { id }, select: { name: true } }),
    getLocale(),
  ]);
  return { title: event?.name ?? translate(locale, "meta.eventDetail") };
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect("/login");

  let access: EventAccess | null = null;
  try {
    access = await getEventAccess(id, user);
  } catch {
    access = null;
  }

  if (!access) {
    const locale = await getLocale();
    return (
      <AppShell user={user}>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-medium text-slate-800">
            {translate(locale, "eventDetail.notFound")}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {translate(locale, "eventDetail.notFoundHint")}
          </p>
          <Link href="/events" className={`${btnSecondary} mt-4`}>
            {translate(locale, "eventDetail.backToList")}
          </Link>
        </div>
      </AppShell>
    );
  }

  const [event, tasks, activities, allUsers] = await Promise.all([
    prisma.event.findUniqueOrThrow({ where: { id }, include: eventDetailInclude }),
    prisma.task.findMany({ where: { eventId: id }, include: taskInclude }),
    prisma.activity.findMany({
      where: { eventId: id },
      include: activityInclude,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.user.findMany({ select: userWithCountsSelect, orderBy: { name: "asc" } }),
  ]);

  return (
    <AppShell user={user}>
      <EventDetailClient
        initialEvent={serializeEventDetail(event, access)}
        initialTasks={sortTasks(tasks.map(serializeTask))}
        initialActivities={activities.map(serializeActivity)}
        user={user}
        allUsers={allUsers.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role as GlobalRole,
        }))}
      />
    </AppShell>
  );
}
