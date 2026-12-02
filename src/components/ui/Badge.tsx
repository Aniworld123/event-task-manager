import {
  EVENT_STATUS_LABEL,
  EVENT_STATUS_STYLE,
  GLOBAL_ROLE_LABEL,
  MEMBER_ROLE_LABEL,
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_STYLE,
  TASK_STATUS_LABEL,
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
  return <Badge className={EVENT_STATUS_STYLE[status]}>{EVENT_STATUS_LABEL[status]}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge className={TASK_STATUS_STYLE[status]}>{TASK_STATUS_LABEL[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge className={TASK_PRIORITY_STYLE[priority]}>{TASK_PRIORITY_LABEL[priority]}</Badge>;
}

export function MemberRoleBadge({ role }: { role: MemberRole }) {
  return (
    <Badge
      className={
        role === "MANAGER"
          ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200"
          : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200"
      }
    >
      {MEMBER_ROLE_LABEL[role]}
    </Badge>
  );
}

export function GlobalRoleBadge({ role }: { role: GlobalRole }) {
  return (
    <Badge
      className={
        role === "ADMIN"
          ? "bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200"
          : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200"
      }
    >
      {GLOBAL_ROLE_LABEL[role]}
    </Badge>
  );
}
