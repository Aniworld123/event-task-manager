import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import { formatRelative } from "@/lib/format";
import type { ActivityItem } from "@/types";

interface ActivityFeedProps {
  activities: ActivityItem[];
  showEvent?: boolean;
  emptyText?: string;
}

export default function ActivityFeed({
  activities,
  showEvent = false,
  emptyText = "Chưa có hoạt động nào",
}: ActivityFeedProps) {
  if (activities.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <ul className="space-y-4">
      {activities.map((activity) => (
        <li key={activity.id} className="flex gap-3">
          <Avatar name={activity.user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-900">{activity.user.name}</span>{" "}
              {activity.detail ?? "đã thao tác trong sự kiện"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400" suppressHydrationWarning>
              {formatRelative(activity.createdAt)}
              {showEvent && activity.event && (
                <>
                  {" · "}
                  <Link
                    href={`/events/${activity.event.id}`}
                    className="text-indigo-600 hover:underline"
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
