import { describe, expect, it } from "vitest";
import { getAvailableSlots, getBookableDates, isBookableDate, overlaps } from "./slots";
import type { BookingRules, Interval, OpeningWindow, SlotQuery } from "./types";

// Mexico City has no DST since 2022: 09:00 local == 15:00Z all year.
const TZ = "America/Mexico_City";
const WEDNESDAY = "2026-11-25";

const rules: BookingRules = {
  slotStepMinutes: 30,
  bufferMinutes: 0,
  minAdvanceMinutes: 0,
  maxAdvanceDays: 30,
};

const hours: OpeningWindow[] = [{ weekday: 3, opens: "09:00", closes: "12:00" }];

const at = (iso: string) => new Date(iso);
const iv = (start: string, end: string): Interval => ({ start: at(start), end: at(end) });
const startsOf = (slots: Interval[]) => slots.map((s) => s.start.toISOString().slice(11, 16));

function query(overrides: Partial<SlotQuery> = {}): SlotQuery {
  return {
    date: WEDNESDAY,
    timeZone: TZ,
    durationMinutes: 30,
    openingHours: hours,
    busy: [],
    rules,
    now: at("2026-11-23T12:00:00Z"),
    ...overrides,
  };
}

describe("overlaps", () => {
  it("detects partial and full overlap", () => {
    expect(overlaps(iv("2026-01-01T10:00Z", "2026-01-01T11:00Z"), iv("2026-01-01T10:30Z", "2026-01-01T11:30Z"))).toBe(true);
    expect(overlaps(iv("2026-01-01T10:00Z", "2026-01-01T12:00Z"), iv("2026-01-01T10:30Z", "2026-01-01T11:00Z"))).toBe(true);
  });

  it("treats intervals as half-open: back-to-back is not an overlap", () => {
    expect(overlaps(iv("2026-01-01T10:00Z", "2026-01-01T11:00Z"), iv("2026-01-01T11:00Z", "2026-01-01T12:00Z"))).toBe(false);
  });
});

describe("getAvailableSlots", () => {
  it("offers every step inside the opening window, converted from local time", () => {
    const slots = getAvailableSlots(query());
    expect(startsOf(slots)).toEqual(["15:00", "15:30", "16:00", "16:30", "17:00", "17:30"]);
    expect(slots[0]).toEqual(iv("2026-11-25T15:00:00Z", "2026-11-25T15:30:00Z"));
  });

  it("TC-011 only offers a start if the whole service fits before closing", () => {
    const slots = getAvailableSlots(query({ durationMinutes: 75 }));
    expect(startsOf(slots)).toEqual(["15:00", "15:30", "16:00", "16:30"]); // 16:30 + 75' = 17:45 ≤ 18:00
  });

  it("returns nothing on a closed weekday", () => {
    expect(getAvailableSlots(query({ date: "2026-11-26" }))).toEqual([]); // Thursday
  });

  it("supports split days (lunch break)", () => {
    const split: OpeningWindow[] = [
      { weekday: 3, opens: "09:00", closes: "10:00" },
      { weekday: 3, opens: "11:00", closes: "12:00" },
    ];
    expect(startsOf(getAvailableSlots(query({ openingHours: split })))).toEqual(["15:00", "15:30", "17:00", "17:30"]);
  });

  it("de-duplicates starts when windows overlap", () => {
    const dup: OpeningWindow[] = [...hours, { weekday: 3, opens: "11:00", closes: "12:00" }];
    expect(startsOf(getAvailableSlots(query({ openingHours: dup })))).toHaveLength(6);
  });

  it("TC-009 excludes slots that overlap an existing appointment", () => {
    const busy = [iv("2026-11-25T16:00:00Z", "2026-11-25T17:00:00Z")];
    const slots = getAvailableSlots(query({ durationMinutes: 45, busy }));
    // 15:00–15:45 fits before; 15:30–16:15 collides; 17:00 is free again.
    expect(startsOf(slots)).toEqual(["15:00", "17:00"]);
  });

  it("keeps the configured buffer on both sides of a busy interval", () => {
    const busy = [iv("2026-11-25T16:00:00Z", "2026-11-25T16:30:00Z")];
    const slots = getAvailableSlots(query({ busy, rules: { ...rules, bufferMinutes: 15 } }));
    // 15:30–16:00 would leave 0' before the busy block; 16:30 would leave 0' after.
    expect(startsOf(slots)).toEqual(["15:00", "17:00", "17:30"]);
  });

  it("does not offer starts sooner than the minimum advance", () => {
    const now = at("2026-11-25T15:10:00Z"); // 09:10 local, same day
    const slots = getAvailableSlots(query({ now, rules: { ...rules, minAdvanceMinutes: 60 } }));
    expect(startsOf(slots)).toEqual(["16:30", "17:00", "17:30"]);
  });

  it("TC-008 returns nothing for a past date", () => {
    expect(getAvailableSlots(query({ now: at("2026-11-26T15:00:00Z") }))).toEqual([]);
  });

  it("returns nothing beyond the maximum advance", () => {
    expect(getAvailableSlots(query({ rules: { ...rules, maxAdvanceDays: 1 } }))).toEqual([]);
  });

  it("uses the business calendar day, not the UTC day, to decide 'today'", () => {
    // 2026-11-26T03:00Z is still Wednesday 21:00 in Mexico City.
    const now = at("2026-11-26T03:00:00Z");
    expect(isBookableDate(WEDNESDAY, now, TZ, rules)).toBe(true);
    expect(getAvailableSlots(query({ now }))).toEqual([]); // but every slot is already past
  });

  it("rejects invalid inputs instead of guessing", () => {
    expect(() => getAvailableSlots(query({ durationMinutes: 0 }))).toThrow(RangeError);
    expect(() => getAvailableSlots(query({ date: "2026-02-30" }))).toThrow(RangeError);
    expect(() =>
      getAvailableSlots(query({ openingHours: [{ weekday: 3, opens: "12:00", closes: "09:00" }] })),
    ).toThrow(RangeError);
  });

  describe("daylight saving time (America/New_York)", () => {
    const NY = "America/New_York";
    const now = at("2026-03-01T00:00:00Z");
    const base = { timeZone: NY, now, durationMinutes: 60, rules: { ...rules, slotStepMinutes: 60 } };

    it("spring forward: a 01:00–04:00 window only lasts two real hours", () => {
      const slots = getAvailableSlots(
        query({ ...base, date: "2026-03-08", openingHours: [{ weekday: 0, opens: "01:00", closes: "04:00" }] }),
      );
      expect(slots.map((s) => s.start.toISOString())).toEqual(["2026-03-08T06:00:00.000Z", "2026-03-08T07:00:00.000Z"]);
    });

    it("fall back: an ambiguous opening time resolves to its later occurrence", () => {
      // 01:00 happens twice; we take the standard-time one (06:00Z), so the window is 3 real hours.
      const slots = getAvailableSlots(
        query({ ...base, now: at("2026-10-25T00:00:00Z"), date: "2026-11-01", openingHours: [{ weekday: 0, opens: "01:00", closes: "04:00" }] }),
      );
      expect(slots.map((s) => s.start.toISOString())).toEqual([
        "2026-11-01T06:00:00.000Z",
        "2026-11-01T07:00:00.000Z",
        "2026-11-01T08:00:00.000Z",
      ]);
    });

    it("fall back: a window after the change is unaffected", () => {
      const slots = getAvailableSlots(
        query({ ...base, now: at("2026-10-25T00:00:00Z"), date: "2026-11-01", openingHours: [{ weekday: 0, opens: "09:00", closes: "11:00" }] }),
      );
      expect(slots.map((s) => s.start.toISOString())).toEqual(["2026-11-01T14:00:00.000Z", "2026-11-01T15:00:00.000Z"]);
    });
  });
});

describe("getBookableDates", () => {
  it("starts on today's business date and spans maxAdvanceDays", () => {
    const dates = getBookableDates(at("2026-11-26T03:00:00Z"), TZ, { ...rules, maxAdvanceDays: 7 });
    expect(dates[0]).toBe("2026-11-25");
    expect(dates.at(-1)).toBe("2026-12-02");
    expect(dates).toHaveLength(8);
  });
});
