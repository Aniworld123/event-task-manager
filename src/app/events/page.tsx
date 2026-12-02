import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { eventVisibilityWhere } from "@/lib/permissions";
import { eventSummaryInclude, serializeEventSummary } from "@/lib/serializers";
import { sortEventsForDisplay } from "@/lib/events";
import AppShell from "@/components/AppShell";
import EventsClient from "@/components/events/EventsClient";

export const metadata: Metadata = { title: "Sự kiện" };
export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const events = await prisma.event.findMany({
    where: eventVisibilityWhere(user),
    include: eventSummaryInclude,
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AppShell user={user}>
      <EventsClient
        initialEvents={sortEventsForDisplay(
          events.map((event) => serializeEventSummary(event, user))
        )}
      />
    </AppShell>
  );
}
