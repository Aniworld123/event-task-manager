"use client";

import { useState } from "react";
import { AlertTriangle, MessageSquare } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge } from "@/components/ui/Badge";
import { useI18n } from "@/components/I18nProvider";
import { TASK_STATUS_DOT, TASK_STATUS_ORDER } from "@/lib/constants";
import { formatDate, isOverdue } from "@/lib/format";
import type { TaskItem, TaskStatus } from "@/types";

interface TaskBoardProps {
  tasks: TaskItem[];
  canManage: boolean;
  currentUserId: string;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onSelect: (task: TaskItem) => void;
}

export default function TaskBoard({
  tasks,
  canManage,
  currentUserId,
  onStatusChange,
  onSelect,
}: TaskBoardProps) {
  const { t, locale } = useI18n();
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  const canDrag = (task: TaskItem) => canManage || task.assigneeId === currentUserId;

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {TASK_STATUS_ORDER.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status);
        const isOver = dragOver === status;

        return (
          <div
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOver !== status) setDragOver(status);
            }}
            onDragLeave={() => setDragOver((prev) => (prev === status ? null : prev))}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(null);
              const taskId = e.dataTransfer.getData("text/plain");
              if (taskId) onStatusChange(taskId, status);
            }}
            className={`flex min-h-[320px] flex-col rounded-xl border p-3 transition ${
              isOver ? "border-orange-400 bg-orange-50/70" : "border-slate-200 bg-slate-100/70"
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${TASK_STATUS_DOT[status]}`} />
                <h3 className="text-sm font-semibold text-slate-700">{t(`taskStatus.${status}`)}</h3>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">
                {columnTasks.length}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-2.5">
              {columnTasks.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                  {t("task.noTasks")}
                </p>
              )}

              {columnTasks.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <div
                    key={task.id}
                    draggable={canDrag(task)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", task.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setDragOver(null)}
                    onClick={() => onSelect(task)}
                    className={`rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-orange-300 hover:shadow ${
                      canDrag(task) ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900">{task.title}</p>
                      <PriorityBadge priority={task.priority} />
                    </div>

                    {task.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{task.description}</p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? "font-medium text-rose-600" : ""
                        }`}
                      >
                        {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                        {task.dueDate ? formatDate(task.dueDate, locale) : t("format.noDeadline")}
                      </span>

                      <div className="flex items-center gap-2">
                        {task.commentCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {task.commentCount}
                          </span>
                        )}
                        {task.assignee ? (
                          <Avatar name={task.assignee.name} size="sm" />
                        ) : (
                          <span className="text-slate-400">{t("task.unassigned")}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
