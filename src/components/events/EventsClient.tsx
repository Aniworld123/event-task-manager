"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import EventCard from "@/components/events/EventCard";
import EventFormModal from "@/components/events/EventFormModal";
import { useI18n } from "@/components/I18nProvider";
import { btnPrimary, inputCls } from "@/components/ui/styles";
import { EVENT_STATUS_VALUES } from "@/lib/constants";
import type { EventStatus, EventSummary } from "@/types";

interface EventsClientProps {
  initialEvents: EventSummary[];
}

export default function EventsClient({ initialEvents }: EventsClientProps) {
  const { t } = useI18n();
  const [events, setEvents] = useState<EventSummary[]>(initialEvents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | EventStatus>("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.location ?? "").toLowerCase().includes(q) ||
        (e.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [events, search, statusFilter]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("events.title")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("events.subtitle", { count: events.length })}
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
          <Plus className="h-4 w-4" />
          {t("events.create")}
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("events.searchPlaceholder")}
            className={`${inputCls} pl-9`}
          />
        </div>
        <div className="w-full sm:w-56">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | EventStatus)}
            className={inputCls}
            aria-label={t("eventForm.status")}
          >
            <option value="ALL">{t("events.allStatuses")}</option>
            {EVENT_STATUS_VALUES.map((value) => (
              <option key={value} value={value}>
                {t(`eventStatus.${value}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">{t("events.empty")}</p>
          <p className="mt-1 text-sm text-slate-500">{t("events.emptyHint")}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}

      <EventFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(event) => {
          setEvents((prev) => [event as EventSummary, ...prev]);
        }}
      />
    </div>
  );
}
