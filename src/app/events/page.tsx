import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { eventVisibilityWhere } from "@/lib/permissions";
import { eventSummaryInclude, serializeEventSummary } from "@/lib/serializers";
import { sortEventsForDisplay } from "@/lib/events";
import { getLocale } from "@/lib/i18n-server";
import { translate } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import EventsClient from "@/components/events/EventsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: translate(locale, "meta.events") };
}

export default async function EventsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const events = await prisma.event.findMany({
    where: eventVisibilityWhere(user),
    include: eventSummaryInclude,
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
