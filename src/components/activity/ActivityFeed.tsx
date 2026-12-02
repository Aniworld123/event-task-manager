"use client";

import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { useI18n } from "@/components/I18nProvider";
import { formatDate, formatRelative } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { ActivityChange, ActivityItem } from "@/types";

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

function describeChange(change: ActivityChange, t: TranslateFn, locale: Locale): string {
  switch (change.type) {
    case "status":
      return t("activity.change.status", { value: t(`taskStatus.${change.value}`) });
    case "priority":
      return t("activity.change.priority", { value: t(`priority.${change.value}`) });
    case "assignee":
      return t("activity.change.assignee", { value: change.value ?? "" });
    case "unassign":
      return t("activity.change.unassign");
    case "due":
      return t("activity.change.due", { value: formatDate(change.value, locale) });
    default:
      return "";
  }
}

/** Dịch một mục nhật ký sang ngôn ngữ đang chọn từ dữ liệu có cấu trúc. */
function describeActivity(activity: ActivityItem, t: TranslateFn, locale: Locale): string {
  const meta = activity.meta;
  if (!meta) return activity.legacyText ?? t("activity.fallback");

  switch (activity.action) {
    case "EVENT_CREATED":
      return t("activity.EVENT_CREATED", { eventName: meta.eventName ?? "" });
    case "EVENT_UPDATED":
      return t("activity.EVENT_UPDATED");
    case "EVENT_STATUS_CHANGED":
      return t("activity.EVENT_STATUS_CHANGED", {
        status: meta.status ? t(`eventStatus.${meta.status}`) : "",
      });
    case "TASK_CREATED":
      return t("activity.TASK_CREATED", { taskTitle: meta.taskTitle ?? "" });
    case "TASK_UPDATED": {
      const changes = (meta.changes ?? [])
        .map((change) => describeChange(change, t, locale))
        .filter(Boolean);
      return t("activity.TASK_UPDATED", {
        taskTitle: meta.taskTitle ?? "",
        changes: changes.join(", "),
      });
    }
    case "TASK_DELETED":
      return t("activity.TASK_DELETED", { taskTitle: meta.taskTitle ?? "" });
    case "COMMENT_ADDED":
      return t("activity.COMMENT_ADDED", { taskTitle: meta.taskTitle ?? "" });
    case "MEMBER_ADDED":
      return t("activity.MEMBER_ADDED", {
        userName: meta.userName ?? "",
        role: meta.role ? t(`role.${meta.role}`) : "",
      });
    case "MEMBER_ROLE_CHANGED":
      return t("activity.MEMBER_ROLE_CHANGED", {
        userName: meta.userName ?? "",
        role: meta.role ? t(`role.${meta.role}`) : "",
      });
    case "MEMBER_REMOVED":
      return t("activity.MEMBER_REMOVED", { userName: meta.userName ?? "" });
    default:
      return t("activity.fallback");
  }
}

interface ActivityFeedProps {
  activities: ActivityItem[];
  showEvent?: boolean;
  emptyText?: string;
}

export default function ActivityFeed({
  activities,
  showEvent = false,
  emptyText,
}: ActivityFeedProps) {
  const { t, locale } = useI18n();

  if (activities.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText ?? t("activity.empty")}</p>;
  }

  return (
    <ul className="space-y-4">
      {activities.map((activity) => (
        <li key={activity.id} className="flex gap-3">
          <Avatar name={activity.user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-900">{activity.user.name}</span>{" "}
              {describeActivity(activity, t, locale)}
            </p>
            <p className="mt-0.5 text-xs text-slate-400" suppressHydrationWarning>
              {formatRelative(activity.createdAt, locale)}
              {showEvent && activity.event && (
                <>
                  {" · "}
                  <Link
                    href={`/events/${activity.event.id}`}
                    className="text-orange-600 hover:underline"
                  >
                    {activity.event.name}
                  </Link>
                </>
              )}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
