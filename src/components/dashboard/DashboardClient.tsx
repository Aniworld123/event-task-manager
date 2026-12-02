"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Loader2,
  TrendingUp,
} from "lucide-react";
import EventCard from "@/components/events/EventCard";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { PriorityBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch, errorMessage } from "@/lib/api";
import { dueLabel, formatDate, isOverdue } from "@/lib/format";
import type { ActivityItem, EventSummary, MyTaskItem, SessionUser } from "@/types";

interface DashboardClientProps {
  user: SessionUser;
  events: EventSummary[];
  myTasks: MyTaskItem[];
  activities: ActivityItem[];
}

export default function DashboardClient({
  user,
  events,
  myTasks: initialMyTasks,
  activities,
}: DashboardClientProps) {
  const { t, locale } = useI18n();
  const [myTasks, setMyTasks] = useState<MyTaskItem[]>(initialMyTasks);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const overdueCount = myTasks.filter((task) => isOverdue(task.dueDate, task.status)).length;
  const avgProgress =
    events.length > 0
      ? Math.round(events.reduce((sum, e) => sum + e.progress, 0) / events.length)
      : 0;

  async function markDone(task: MyTaskItem) {
    setBusyId(task.id);
    setError("");
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "DONE" }),
      });
      setMyTasks((prev) => prev.filter((item) => item.id !== task.id));
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusyId(null);
    }
  }

  const stats = [
    {
      label: t("dashboard.stat.events"),
      value: String(events.length),
      icon: CalendarRange,
      color: "bg-orange-50 text-orange-600",
    },
    {
      label: t("dashboard.stat.openTasks"),
      value: String(myTasks.length),
      icon: ClipboardList,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: t("dashboard.stat.overdue"),
      value: String(overdueCount),
      icon: AlertTriangle,
      color: overdueCount > 0 ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-500",
    },
    {
      label: t("dashboard.stat.avgProgress"),
      value: `${avgProgress}%`,
      icon: TrendingUp,
      color: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          {t("dashboard.title", { name: user.name })}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("dashboard.subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.color}`}>
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {t("dashboard.recentEvents")}
              </h2>
              <Link
                href="/events"
                className="text-sm font-medium text-orange-600 hover:text-orange-700"
              >
                {t("dashboard.viewAll")}
              </Link>
            </div>

            {events.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">{t("dashboard.noEvents")}</p>
                <p className="mt-1 text-sm text-slate-500">{t("dashboard.noEventsHint")}</p>
                <Link
                  href="/events"
                  className="mt-4 inline-flex items-center rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
                >
                  {t("dashboard.createEvent")}
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {events.slice(0, 4).map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {t("dashboard.myTasks", { count: myTasks.length })}
              </h2>
            </div>

            {error && (
              <p className="mx-5 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}

            {myTasks.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                {t("dashboard.noMyTasks")}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {myTasks.map((task) => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  const label = dueLabel(task.dueDate, task.status, locale);
                  return (
                    <li key={task.id} className="flex items-start gap-3 px-5 py-4">
                      <button
                        type="button"
                        onClick={() => markDone(task)}
                        disabled={busyId === task.id}
                        title={t("dashboard.markDone")}
                        aria-label={t("dashboard.markDoneAria", { title: task.title })}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 text-transparent transition hover:border-emerald-500 hover:text-emerald-500 disabled:opacity-50"
                      >
                        {busyId === task.id ? (
                          <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/events/${task.event.id}`}
                          className="text-sm font-medium text-slate-900 hover:text-orange-600"
                        >
                          {task.title}
                        </Link>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: task.event.color }}
                            />
                            {task.event.name}
                          </span>
                          <span>·</span>
                          <span className={overdue ? "font-medium text-rose-600" : ""}>
                            {task.dueDate ? formatDate(task.dueDate, locale) : t("format.noDeadline")}
                            {label ? ` (${label})` : ""}
                          </span>
                        </p>
                      </div>

                      <PriorityBadge priority={task.priority} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              {t("dashboard.recentActivity")}
            </h2>
            <ActivityFeed activities={activities} showEvent emptyText={t("dashboard.noActivity")} />
          </section>
        </div>
      </div>
    </div>
  );
}
