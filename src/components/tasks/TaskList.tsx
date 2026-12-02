"use client";

import { AlertTriangle, MessageSquare } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge, TaskStatusBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { TASK_STATUS_ORDER } from "@/lib/constants";
import { dueLabel, formatDate, isOverdue } from "@/lib/format";
import type { TaskItem, TaskStatus } from "@/types";

interface TaskListProps {
  tasks: TaskItem[];
  canManage: boolean;
  currentUserId: string;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onSelect: (task: TaskItem) => void;
}

export default function TaskList({
  tasks,
  canManage,
  currentUserId,
  onStatusChange,
  onSelect,
}: TaskListProps) {
  const { t, locale } = useI18n();

  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">{t("task.emptyTitle")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("task.emptyHint")}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-orange-50/60">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                {t("task.table.title")}
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                {t("task.table.status")}
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                {t("task.table.priority")}
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                {t("task.table.assignee")}
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                {t("task.table.due")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              const canChangeStatus = canManage || task.assigneeId === currentUserId;
              const label = dueLabel(task.dueDate, task.status, locale);

              return (
                <tr
                  key={task.id}
                  onClick={() => onSelect(task)}
                  className="cursor-pointer transition hover:bg-orange-50/40"
                >
                  <td className="max-w-md px-4 py-3">
                    <p className="font-medium text-slate-900">{task.title}</p>
                    {task.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{task.description}</p>
                    )}
                    {task.commentCount > 0 && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">
                        <MessageSquare className="h-3 w-3" />
                        {t("task.commentsCount", { count: task.commentCount })}
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {canChangeStatus ? (
                      <select
                        value={task.status}
                        onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                        aria-label={t("task.statusAria", { title: task.title })}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                      >
                        {TASK_STATUS_ORDER.map((value) => (
                          <option key={value} value={value}>
                            {t(`taskStatus.${value}`)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <TaskStatusBadge status={task.status} />
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <PriorityBadge priority={task.priority} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    {task.assignee ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={task.assignee.name} size="sm" />
                        <span className="text-slate-700">{task.assignee.name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400">{t("task.unassigned")}</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <div className={overdue ? "font-medium text-rose-600" : "text-slate-700"}>
                      <span className="inline-flex items-center gap-1">
                        {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                        {task.dueDate ? formatDate(task.dueDate, locale) : "—"}
                      </span>
                      {label && <p className="text-xs text-slate-400">{label}</p>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
