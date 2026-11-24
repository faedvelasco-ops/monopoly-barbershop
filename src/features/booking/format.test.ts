import { describe, expect, it } from "vitest";
import type { OpeningWindow } from "@/features/availability/types";
import { dayChipParts, formatAppointmentDateTime, formatLongDate, formatTime, hasOpeningHours } from "./format";

describe("booking format", () => {
  it("formats calendar dates without shifting the day", () => {
    expect(formatLongDate("2026-11-29")).toBe("domingo, 29 de noviembre");
    expect(dayChipParts("2026-11-29")).toEqual({ weekday: "dom", day: "29", month: "nov" });
  });

  it("formats instants in the business time zone, not the machine's", () => {
    const instant = "2026-11-29T16:30:00.000Z";
    expect(formatTime(instant, "America/Mexico_City")).toBe("10:30");
    expect(formatTime(instant, "Europe/Madrid")).toBe("17:30");
    expect(formatAppointmentDateTime(instant, "America/Mexico_City")).toBe("domingo, 29 de noviembre · 10:30");
  });

  it("detects days without opening hours across schedules", () => {
    const weekdays: OpeningWindow[] = [{ weekday: 1, opens: "10:00", closes: "20:00" }];
    const sundays: OpeningWindow[] = [{ weekday: 0, opens: "08:00", closes: "12:00" }];
    expect(hasOpeningHours("2026-11-29", [weekdays])).toBe(false); // Sunday
    expect(hasOpeningHours("2026-11-29", [weekdays, sundays])).toBe(true);
    expect(hasOpeningHours("2026-11-30", [weekdays])).toBe(true); // Monday
  });
});
