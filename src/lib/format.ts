import { translate, type Locale } from "@/lib/i18n";

import type { TaskStatus } from "@/types";

/**
 * Ngày (dueDate, startDate, endDate) được lưu ở UTC 00:00 nên luôn hiển thị
 * theo giờ UTC để không bị lệch ngày theo múi giờ của trình duyệt.
 */
export function formatDate(iso?: string | null, locale: Locale = "vi"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";

  if (locale === "en") {
    return new Intl.DateTimeFormat("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  }

  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getUTCFullYear()}`;
}

export function formatDateTime(iso?: string | null, locale: Locale = "vi"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(locale === "en" ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Chuyển ISO sang định dạng yyyy-MM-dd cho input[type=date]. */
export function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function formatCurrency(value?: number | null, locale: Locale = "vi"): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "vi-VN").format(value) + " ₫";
}

/** Ngày hôm nay theo giờ UTC, định dạng yyyy-MM-dd. */
function todayUtc(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

export function isOverdue(dueDate?: string | null, status?: TaskStatus): boolean {
  if (!dueDate || status === "DONE") return false;
  const due = new Date(dueDate).getTime();
  if (Number.isNaN(due)) return false;
  return due < todayUtc();
}

/** Số ngày còn lại tới hạn (âm nếu đã quá hạn). */
export function daysUntil(dueDate?: string | null): number | null {
  if (!dueDate) return null;
  const due = new Date(dueDate).getTime();
  if (Number.isNaN(due)) return null;
  return Math.round((due - todayUtc()) / 86_400_000);
}

export function dueLabel(
  dueDate?: string | null,
  status?: TaskStatus,
  locale: Locale = "vi"
): string {
  const days = daysUntil(dueDate);
  if (days === null) return "";
  if (status === "DONE") return "";
  if (days < 0) return translate(locale, "format.overdueDays", { days: Math.abs(days) });
  if (days === 0) return translate(locale, "format.today");
  if (days === 1) return translate(locale, "format.tomorrow");
  return translate(locale, "format.daysLeft", { days });
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  "bg-orange-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-blue-500",
  "bg-violet-500",
  "bg-cyan-500",
];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function formatRelative(iso: string, locale: Locale = "vi"): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const diffSec = Math.round((Date.now() - time) / 1000);
  if (diffSec < 60) return translate(locale, "format.justNow");
  if (diffSec < 3600) return translate(locale, "format.minutesAgo", { count: Math.floor(diffSec / 60) });
  if (diffSec < 86400) return translate(locale, "format.hoursAgo", { count: Math.floor(diffSec / 3600) });
  if (diffSec < 86400 * 7) return translate(locale, "format.daysAgo", { count: Math.floor(diffSec / 86400) });
  return formatDate(iso, locale);
}
