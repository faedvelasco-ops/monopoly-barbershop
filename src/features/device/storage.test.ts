import { describe, expect, it } from "vitest";
import { splitAppointments, type DeviceAppointment } from "./storage";

const base: Omit<DeviceAppointment, "id" | "startsAt" | "endsAt" | "status"> = {
  timeZone: "America/Mexico_City",
  barber: { id: "b", name: "Barbero A" },
  service: { id: "s", name: "Corte", durationMinutes: 45, priceCents: 25_000 },
  savedAt: "2026-11-20T00:00:00.000Z",
};
const appt = (id: string, startsAt: string, endsAt: string, status: DeviceAppointment["status"] = "confirmed") => ({
  ...base,
  id,
  startsAt,
  endsAt,
  status,
});

describe("splitAppointments", () => {
  const now = new Date("2026-11-25T16:00:00.000Z");

  it("puts future and in-progress appointments in 'upcoming', soonest first", () => {
    const later = appt("later", "2026-12-01T16:00:00.000Z", "2026-12-01T16:45:00.000Z");
    const soon = appt("soon", "2026-11-26T16:00:00.000Z", "2026-11-26T16:45:00.000Z");
    const inProgress = appt("now", "2026-11-25T15:30:00.000Z", "2026-11-25T16:15:00.000Z");
    expect(splitAppointments([later, soon, inProgress], now).upcoming.map((a) => a.id)).toEqual(["now", "soon", "later"]);
  });

  it("sends finished and cancelled appointments to history, newest first", () => {
    const past = appt("past", "2026-11-20T16:00:00.000Z", "2026-11-20T16:45:00.000Z");
    const older = appt("older", "2026-11-10T16:00:00.000Z", "2026-11-10T16:45:00.000Z");
    const cancelled = appt("cancelled", "2026-12-01T16:00:00.000Z", "2026-12-01T16:45:00.000Z", "cancelled");
    const { upcoming, history } = splitAppointments([older, cancelled, past], now);
    expect(upcoming).toEqual([]);
    expect(history.map((a) => a.id)).toEqual(["cancelled", "past", "older"]);
  });
});
