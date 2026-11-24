import { addDays, localDateOf, parseLocalDate, weekdayOf, zonedToInstant } from "./local-time";
import type { BookingRules, Interval, LocalDate, Slot, SlotQuery } from "./types";

const MINUTE = 60_000;

/** `[a)` and `[b)` overlap — ARCHITECTURE.md §5: new_start < existing_end AND new_end > existing_start. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && a.end > b.start;
}

/** Calendar days (business zone) a customer may book, today first. */
export function getBookableDates(now: Date, timeZone: string, rules: BookingRules): LocalDate[] {
  const today = localDateOf(now, timeZone);
  return Array.from({ length: rules.maxAdvanceDays + 1 }, (_, i) => addDays(today, i));
}

export function isBookableDate(date: LocalDate, now: Date, timeZone: string, rules: BookingRules) {
  parseLocalDate(date); // throws on malformed input so it is never mistaken for "not bookable"
  const today = localDateOf(now, timeZone);
  return date >= today && date <= addDays(today, rules.maxAdvanceDays);
}

/**
 * Start times a customer can book for one barber on one day.
 *
 * This is the *offer* shown in the UI. It is not a reservation guarantee: the
 * booking endpoint must re-check, and the database exclusion constraint is the
 * final authority against double booking (ARCHITECTURE.md §5).
 */
export function getAvailableSlots(query: SlotQuery): Slot[] {
  const { date, timeZone, durationMinutes, openingHours, busy, rules, now } = query;
  assertPositive("durationMinutes", durationMinutes);
  assertPositive("slotStepMinutes", rules.slotStepMinutes);

  if (!isBookableDate(date, now, timeZone, rules)) return [];

  const weekday = weekdayOf(date);
  const earliestStart = now.getTime() + rules.minAdvanceMinutes * MINUTE;
  const duration = durationMinutes * MINUTE;
  const buffer = rules.bufferMinutes * MINUTE;
  const step = rules.slotStepMinutes * MINUTE;

  const starts = new Set<number>();

  for (const window of openingHours) {
    if (window.weekday !== weekday) continue;
    const open = zonedToInstant(date, window.opens, timeZone).getTime();
    const close = zonedToInstant(date, window.closes, timeZone).getTime();
    if (close <= open) throw new RangeError(`Opening window ${window.opens}–${window.closes} closes before it opens`);

    for (let start = open; start + duration <= close; start += step) {
      if (start < earliestStart) continue;
      // Pad both sides by the buffer so the gap to any busy interval is ≥ buffer.
      const padded = { start: new Date(start - buffer), end: new Date(start + duration + buffer) };
      if (busy.some((interval) => overlaps(padded, interval))) continue;
      starts.add(start);
    }
  }

  return [...starts]
    .sort((a, b) => a - b)
    .map((start) => ({ start: new Date(start), end: new Date(start + duration) }));
}

function assertPositive(name: string, value: number) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive integer, got ${value}`);
  }
}
