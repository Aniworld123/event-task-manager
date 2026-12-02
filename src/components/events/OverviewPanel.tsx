"use client";

import { AlertTriangle, Calendar, MapPin, Wallet } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge, TaskStatusBadge } from "@/components/ui/Badge";
import ProgressBar from "@/components/ui/ProgressBar";
import { useI18n } from "@/components/I18nProvider";
import { TASK_STATUS_DOT, TASK_STATUS_ORDER } from "@/lib/constants";
import { eventDateText } from "@/lib/events";
import { dueLabel, formatCurrency, formatDate, isOverdue } from "@/lib/format";
import type { EventDetail, TaskItem } from "@/types";

interface OverviewPanelProps {
  event: EventDetail;
  tasks: TaskItem[];
  onOpenTask: (task: TaskItem) => void;
}

export default function OverviewPanel({ event, tasks, onOpenTask }: OverviewPanelProps) {
  const { t, locale } = useI18n();
  const { stats } = event;

  const upcoming = tasks.filter((task) => task.status !== "DONE").slice(0, 6);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t("overview.infoTitle")}</h2>
          {event.description ? (
            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{event.description}</p>
          ) : (
            <p className="mt-2 text-sm italic text-slate-400">{t("overview.noDescription")}</p>
          )}

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
              <div>
                <dt className="text-xs text-slate-500">{t("overview.time")}</dt>
                <dd className="text-sm text-slate-800">{eventDateText(event, locale)}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
              <div>
                <dt className="text-xs text-slate-500">{t("overview.location")}</dt>
                <dd className="text-sm text-slate-800">{event.location || t("format.notSet")}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
              <div>
                <dt className="text-xs text-slate-500">{t("overview.budget")}</dt>
                <dd className="text-sm text-slate-800">{formatCurrency(event.budget, locale)}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Avatar name={event.createdBy?.name ?? "?"} size="sm" />
              <div>
                <dt className="text-xs text-slate-500">{t("overview.creator")}</dt>
                <dd className="text-sm text-slate-800">{event.createdBy?.name ?? "—"}</dd>
              </div>
            </div>
          </dl>

          <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {t("overview.yourRole")}{" "}
            <span className="font-medium text-orange-700">{t(`role.${event.role}`)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t("overview.upcomingTitle")}</h2>
          {upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">{t("overview.allDone")}</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                const label = dueLabel(task.dueDate, task.status, locale);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-orange-50/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                        <p
                          className={`mt-0.5 text-xs ${
                            overdue ? "font-medium text-rose-600" : "text-slate-500"
                          }`}
                        >
                          {task.dueDate ? formatDate(task.dueDate, locale) : t("format.noDeadline")}
                          {label ? ` · ${label}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <PriorityBadge priority={task.priority} />
                        <TaskStatusBadge status={task.status} />
                        {task.assignee && <Avatar name={task.assignee.name} size="sm" />}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">{t("overview.progressTitle")}</h2>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.progress}%</p>
          <p className="mt-1 text-sm text-slate-500">
            {t("overview.tasksCompleted", { done: stats.done, total: stats.total })}
          </p>
          <ProgressBar value={stats.progress} color={event.color} className="mt-3" />

          <ul className="mt-5 space-y-2.5">
            {TASK_STATUS_ORDER.map((status) => {
              const count =
                status === "TODO"
                  ? stats.todo
                  : status === "IN_PROGRESS"
                    ? stats.inProgress
                    : status === "REVIEW"
                      ? stats.review
                      : stats.done;
              const percent = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <li key={status}>
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${TASK_STATUS_DOT[status]}`} />
                      {t(`taskStatus.${status}`)}
                    </span>
                    <span className="font-medium text-slate-700">
                      {count} · {percent}%
                    </span>
                  </div>
                  <ProgressBar value={percent} className="h-1.5" />
                </li>
              );
            })}
          </ul>

          {stats.overdue > 0 && (
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {t("overview.overdueAlert", { count: stats.overdue })}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            {t("overview.membersTitle", { count: event.members.length })}
          </h2>
          <ul className="mt-3 space-y-3">
            {event.members.map((member) => (
              <li key={member.id} className="flex items-center gap-3">
                <Avatar name={member.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-800">{member.name}</p>
                  <p className="truncate text-xs text-slate-400">{member.email}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
