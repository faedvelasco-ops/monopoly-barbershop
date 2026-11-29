import { describe, expect, it } from "vitest";
import type { OpeningWindow } from "@/features/availability/types";
import { formatDuration, formatPrice, summarizeHours } from "./format";

describe("formatPrice", () => {
  it("omits decimals for whole amounts and keeps them otherwise", () => {
    expect(formatPrice(25_000, "MXN", "es-MX")).toBe("$250");
    expect(formatPrice(25_050, "MXN", "es-MX")).toBe("$250.50");
  });
});

describe("formatDuration", () => {
  it.each([
    [30, "30 min"],
    [60, "1 h"],
    [75, "1 h 15 min"],
  ])("%i → %s", (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe("summarizeHours", () => {
  it("merges consecutive days with the same schedule and lists closed days", () => {
    const windows: OpeningWindow[] = [
      ...([1, 2, 3, 4, 5] as const).map((weekday) => ({ weekday, opens: "10:00", closes: "20:00" })),
      { weekday: 6, opens: "09:00", closes: "18:00" },
    ];
    expect(summarizeHours(windows)).toEqual([
      { label: "Lun – Vie", hours: "10:00 – 20:00", closed: false },
      { label: "Sábado", hours: "09:00 – 18:00", closed: false },
      { label: "Domingo", hours: "Cerrado", closed: true },
    ]);
  });

  it("says 'Todos los días' when the whole week shares one schedule", () => {
    const windows: OpeningWindow[] = ([0, 1, 2, 3, 4, 5, 6] as const).map((weekday) => ({ weekday, opens: "08:00", closes: "22:00" }));
    expect(summarizeHours(windows)).toEqual([{ label: "Todos los días", hours: "08:00 – 22:00", closed: false }]);
  });

  it("a week with no hours at all reads 'Todos los días: Cerrado'", () => {
    expect(summarizeHours([])).toEqual([{ label: "Todos los días", hours: "Cerrado", closed: true }]);
  });

  it("shows split days in chronological order regardless of input order", () => {
    const windows: OpeningWindow[] = [
      { weekday: 1, opens: "16:00", closes: "20:00" },
      { weekday: 1, opens: "10:00", closes: "14:00" },
    ];
    expect(summarizeHours(windows)[0]).toEqual({ label: "Lunes", hours: "10:00 – 14:00 · 16:00 – 20:00", closed: false });
  });

  it("does not merge non-consecutive days with the same hours", () => {
    const windows: OpeningWindow[] = [
      { weekday: 1, opens: "10:00", closes: "20:00" },
      { weekday: 3, opens: "10:00", closes: "20:00" },
    ];
    expect(summarizeHours(windows).map((r) => r.label)).toEqual(["Lunes", "Martes", "Miércoles", "Jue – Dom"]);
  });
});
