import { TZDate } from "@date-fns/tz";
import type { LocalDate, WallTime, Weekday } from "./types";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseLocalDate(date: LocalDate): { year: number; month: number; day: number } {
  const match = DATE_RE.exec(date);
  if (!match) throw new RangeError(`Invalid local date "${date}", expected YYYY-MM-DD`);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new RangeError(`Invalid local date "${date}"`);
  }
  return { year, month, day };
}

export function parseWallTime(time: WallTime): { hours: number; minutes: number } {
  const match = TIME_RE.exec(time);
  if (!match) throw new RangeError(`Invalid wall time "${time}", expected HH:mm`);
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

export function wallTimeToMinutes(time: WallTime): number {
  const { hours, minutes } = parseWallTime(time);
  return hours * 60 + minutes;
}

/** Absolute instant for a wall-clock time on a calendar date in `timeZone`. */
export function zonedToInstant(date: LocalDate, time: WallTime, timeZone: string): Date {
  const { year, month, day } = parseLocalDate(date);
  const { hours, minutes } = parseWallTime(time);
  return new Date(new TZDate(year, month - 1, day, hours, minutes, timeZone).getTime());
}

/** Calendar date that `instant` falls on in `timeZone`. */
export function localDateOf(instant: Date, timeZone: string): LocalDate {
  const zoned = new TZDate(instant.getTime(), timeZone);
  return formatLocalDate(zoned.getFullYear(), zoned.getMonth() + 1, zoned.getDate());
}

/** Weekday of a calendar date (time-zone independent). */
export function weekdayOf(date: LocalDate): Weekday {
  const { year, month, day } = parseLocalDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as Weekday;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const { year, month, day } = parseLocalDate(date);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return formatLocalDate(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}

function formatLocalDate(year: number, month: number, day: number): LocalDate {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
