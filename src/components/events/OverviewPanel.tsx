"use client";

import { AlertTriangle, Calendar, MapPin, Wallet } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge, TaskStatusBadge } from "@/components/ui/Badge";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  EVENT_ROLE_LABEL,
  TASK_STATUS_DOT,
  TASK_STATUS_LABEL,
  TASK_STATUS_ORDER,
} from "@/lib/constants";
import { dueLabel, formatCurrency, formatDate, isOverdue } from "@/lib/format";
import type { EventDetail, TaskItem } from "@/types";

interface OverviewPanelProps {
  event: EventDetail;
  tasks: TaskItem[];
  onOpenTask: (task: TaskItem) => void;
}

export default function OverviewPanel({ event, tasks, onOpenTask }: OverviewPanelProps) {
  const { stats } = event;

  const dateText = event.startDate
    ? event.endDate && event.endDate !== event.startDate
      ? `${formatDate(event.startDate)} – ${formatDate(event.endDate)}`
      : formatDate(event.startDate)
    : "Chưa xác định";

  const upcoming = tasks.filter((t) => t.status !== "DONE").slice(0, 6);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Thông tin sự kiện</h2>
          {event.description ? (
            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{event.description}</p>
          ) : (
            <p className="mt-2 text-sm italic text-slate-400">Chưa có mô tả</p>
          )}

          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Thời gian</dt>
                <dd className="text-sm text-slate-800">{dateText}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Địa điểm</dt>
                <dd className="text-sm text-slate-800">{event.location || "Chưa xác định"}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <dt className="text-xs text-slate-500">Ngân sách</dt>
                <dd className="text-sm text-slate-800">{formatCurrency(event.budget)}</dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Avatar name={event.createdBy?.name ?? "?"} size="sm" />
              <div>
                <dt className="text-xs text-slate-500">Người tạo</dt>
                <dd className="text-sm text-slate-800">{event.createdBy?.name ?? "—"}</dd>
              </div>
            </div>
          </dl>

          <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
            Vai trò của bạn trong sự kiện này:{" "}
            <span className="font-medium text-slate-700">{EVENT_ROLE_LABEL[event.role]}</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Việc sắp tới hạn</h2>
          {upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Tất cả công việc đã hoàn thành.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                const label = dueLabel(task.dueDate, task.status);
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                        <p
                          className={`mt-0.5 text-xs ${
                            overdue ? "font-medium text-rose-600" : "text-slate-500"
                          }`}
                        >
                          {task.dueDate ? formatDate(task.dueDate) : "Không có hạn"}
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
          <h2 className="text-base font-semibold text-slate-900">Tiến độ</h2>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.progress}%</p>
          <p className="mt-1 text-sm text-slate-500">
            {stats.done}/{stats.total} công việc hoàn thành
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
                      {TASK_STATUS_LABEL[status]}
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
              {stats.overdue} công việc đang quá hạn
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Thành viên ({event.members.length})</h2>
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
