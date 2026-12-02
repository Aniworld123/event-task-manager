"use client";

import { useTranslate } from "@/components/I18nProvider";
import {
  EVENT_STATUS_STYLE,
  TASK_PRIORITY_STYLE,
  TASK_STATUS_STYLE,
} from "@/lib/constants";
import type { EventStatus, GlobalRole, MemberRole, TaskPriority, TaskStatus } from "@/types";

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {children}
    </span>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const t = useTranslate();
  return <Badge className={EVENT_STATUS_STYLE[status]}>{t(`eventStatus.${status}`)}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const t = useTranslate();
  return <Badge className={TASK_STATUS_STYLE[status]}>{t(`taskStatus.${status}`)}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const t = useTranslate();
  return <Badge className={TASK_PRIORITY_STYLE[priority]}>{t(`priority.${priority}`)}</Badge>;
}

export function MemberRoleBadge({ role }: { role: MemberRole }) {
  const t = useTranslate();
  return (
    <Badge
      className={
        role === "MANAGER"
          ? "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200"
          : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200"
      }
    >
      {t(`role.${role}`)}
    </Badge>
  );
}

export function GlobalRoleBadge({ role }: { role: GlobalRole }) {
  const t = useTranslate();
  return (
    <Badge
      className={
        role === "ADMIN"
          ? "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200"
          : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200"
      }
    >
      {t(`role.${role}`)}
    </Badge>
  );
}
