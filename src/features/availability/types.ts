/** Calendar date in the business time zone, `YYYY-MM-DD`. */
export type LocalDate = string;

/** Wall-clock time in the business time zone, `HH:mm` (24h). */
export type WallTime = string;

/** 0 = Sunday … 6 = Saturday (same as `Date#getDay`). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * One opening window. A weekday may have several (e.g. a lunch break splits
 * the day in two); a weekday with none is closed.
 */
export interface OpeningWindow {
  weekday: Weekday;
  opens: WallTime;
  closes: WallTime;
}

/** Half-open time interval `[start, end)` as absolute instants. */
export interface Interval {
  start: Date;
  end: Date;
}

export interface BookingRules {
  /** Granularity of offered start times. */
  slotStepMinutes: number;
  /** Minimum free time required between two appointments. */
  bufferMinutes: number;
  /** How long from `now` the earliest bookable start is. */
  minAdvanceMinutes: number;
  /** Furthest calendar day (relative to today in the business zone) that can be booked. */
  maxAdvanceDays: number;
}

export interface SlotQuery {
  date: LocalDate;
  timeZone: string;
  durationMinutes: number;
  openingHours: readonly OpeningWindow[];
  /** Existing active appointments and blocks for the barber. */
  busy: readonly Interval[];
  rules: BookingRules;
  now: Date;
}

export type Slot = Interval;
