"use client";

import { AlertTriangle, MessageSquare } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { PriorityBadge, TaskStatusBadge } from "@/components/ui/Badge";
import { TASK_STATUS_OPTIONS } from "@/lib/constants";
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
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">Không có công việc nào</p>
        <p className="mt-1 text-sm text-slate-500">Thay đổi bộ lọc hoặc thêm công việc mới.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Công việc</th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                Trạng thái
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                Ưu tiên
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                Người phụ trách
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-600">
                Hạn chót
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              const canChangeStatus = canManage || task.assigneeId === currentUserId;
              const label = dueLabel(task.dueDate, task.status);

              return (
                <tr
                  key={task.id}
                  onClick={() => onSelect(task)}
                  className="cursor-pointer transition hover:bg-slate-50"
                >
                  <td className="max-w-md px-4 py-3">
                    <p className="font-medium text-slate-900">{task.title}</p>
                    {task.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{task.description}</p>
                    )}
                    {task.commentCount > 0 && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">
                        <MessageSquare className="h-3 w-3" />
                        {task.commentCount} bình luận
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {canChangeStatus ? (
                      <select
                        value={task.status}
                        onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                        aria-label={`Trạng thái của ${task.title}`}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      >
                        {TASK_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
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
                      <span className="text-slate-400">Chưa gán</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <div className={overdue ? "font-medium text-rose-600" : "text-slate-700"}>
                      <span className="inline-flex items-center gap-1">
                        {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                        {task.dueDate ? formatDate(task.dueDate) : "—"}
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
