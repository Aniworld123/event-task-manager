import { translate, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import type { EventSummary } from "@/types";

function time(value: string | null): number {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function startOfToday(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Thứ tự hiển thị mặc định: sự kiện sắp tới (gần nhất trước), rồi sự kiện đã diễn ra
 * (mới nhất trước), cuối cùng là sự kiện chưa có ngày.
 */
export function sortEventsForDisplay<T extends Pick<EventSummary, "startDate" | "createdAt">>(
  events: T[]
): T[] {
  const today = startOfToday();
  const upcoming: T[] = [];
  const past: T[] = [];
  const undated: T[] = [];

  for (const event of events) {
    if (!event.startDate) undated.push(event);
    else if (time(event.startDate) >= today) upcoming.push(event);
    else past.push(event);
  }

  upcoming.sort((a, b) => time(a.startDate) - time(b.startDate));
  past.sort((a, b) => time(b.startDate) - time(a.startDate));
  undated.sort((a, b) => time(b.createdAt) - time(a.createdAt));

  return [...upcoming, ...past, ...undated];
}

/** Chuỗi hiển thị khoảng thời gian của sự kiện. */
export function eventDateText(
  event: { startDate: string | null; endDate: string | null },
  locale: Locale
): string {
  if (!event.startDate) return translate(locale, "format.noDate");
  if (event.endDate && event.endDate !== event.startDate) {
    return `${formatDate(event.startDate, locale)} – ${formatDate(event.endDate, locale)}`;
  }
  return formatDate(event.startDate, locale);
}
