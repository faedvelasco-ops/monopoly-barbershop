import { parseLocalDate, weekdayOf } from "@/features/availability/local-time";
import type { LocalDate, OpeningWindow } from "@/features/availability/types";

// Calendar dates are time-zone free: format them as UTC midnight so the
// viewer's own zone can never shift the day.
function calendarDate(date: LocalDate) {
  const { year, month, day } = parseLocalDate(date);
  return new Date(Date.UTC(year, month - 1, day));
}

/** "domingo, 29 de noviembre" — accessible name of a day option. */
export function formatLongDate(date: LocalDate, locale = "es"): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(
    calendarDate(date),
  );
}

/** Parts for the compact day chip: { weekday: "dom", day: "29", month: "nov" }. */
export function dayChipParts(date: LocalDate, locale = "es") {
  const d = calendarDate(date);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(d).replace(".", "");
  return { weekday: part({ weekday: "short" }), day: part({ day: "numeric" }), month: part({ month: "short" }) };
}

/** "10:30" in the business time zone. */
export function formatTime(instant: Date | string, timeZone: string, locale = "es"): string {
  return new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    new Date(instant),
  );
}

/** "domingo, 29 de noviembre · 10:30" in the business time zone. */
export function formatAppointmentDateTime(instant: Date | string, timeZone: string, locale = "es"): string {
  const date = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", day: "numeric", month: "long" }).format(
    new Date(instant),
  );
  return `${date} · ${formatTime(instant, timeZone, locale)}`;
}

/** Whether any of the given schedules has opening windows on that weekday. */
export function hasOpeningHours(date: LocalDate, schedules: readonly (readonly OpeningWindow[])[]): boolean {
  const weekday = weekdayOf(date);
  return schedules.some((windows) => windows.some((w) => w.weekday === weekday));
}
