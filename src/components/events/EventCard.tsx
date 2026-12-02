import Link from "next/link";
import { AlertTriangle, Calendar, CheckCircle2, MapPin } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { EventStatusBadge } from "@/components/ui/Badge";
import ProgressBar from "@/components/ui/ProgressBar";
import { EVENT_ROLE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { EventSummary } from "@/types";

export default function EventCard({ event }: { event: EventSummary }) {
  const dateText = event.startDate
    ? event.endDate && event.endDate !== event.startDate
      ? `${formatDate(event.startDate)} – ${formatDate(event.endDate)}`
      : formatDate(event.startDate)
    : "Chưa có ngày";

  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md"
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: event.color }} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-semibold text-slate-900 group-hover:text-indigo-600">
            {event.name}
          </h3>
          <EventStatusBadge status={event.status} />
        </div>

        {event.description && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-500">{event.description}</p>
        )}

        <div className="mt-3 space-y-1.5 text-sm text-slate-500">
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            {dateText}
          </p>
          {event.location && (
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>Tiến độ</span>
            <span className="font-medium text-slate-700">{event.progress}%</span>
          </div>
          <ProgressBar value={event.progress} color={event.color} />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex -space-x-1.5">
            {event.members.slice(0, 4).map((m) => (
              <Avatar key={m.userId} name={m.name} size="sm" className="ring-2 ring-white" />
            ))}
            {event.memberCount > 4 && (
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-medium text-slate-600 ring-2 ring-white">
                +{event.memberCount - 4}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              {event.doneCount}/{event.taskCount}
            </span>
            {event.overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                <AlertTriangle className="h-3.5 w-3.5" />
                {event.overdueCount} quá hạn
              </span>
            )}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
              {EVENT_ROLE_LABEL[event.role]}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
