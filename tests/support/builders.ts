import { randomInt, randomUUID } from "node:crypto";
import { addDays, localDateOf, weekdayOf, zonedToInstant } from "@/features/availability/local-time";
import type { LocalDate } from "@/features/availability/types";

/** Unique, obviously fictitious Mexican mobile number (+52 55 9xxx xxxx). */
export function uniquePhone() {
  return `+52559${String(randomInt(0, 10_000_000)).padStart(7, "0")}`;
}

export function customer(overrides: Partial<{ name: string; phone: string; email: string }> = {}) {
  return { name: "Cliente Prueba", phone: uniquePhone(), email: "", ...overrides };
}

/**
 * Sundays that are bookable: at least two days ahead (clear of min advance)
 * and within maxAdvanceDays. Test barbers work only on Sundays (createBarber).
 */
export function upcomingSundays(timeZone: string, maxAdvanceDays: number, now = new Date()): LocalDate[] {
  const today = localDateOf(now, timeZone);
  const out: LocalDate[] = [];
  for (let i = 2; i <= maxAdvanceDays; i++) {
    const date = addDays(today, i);
    if (weekdayOf(date) === 0) out.push(date);
  }
  return out;
}

/** A random quarter-hour start on a random upcoming Sunday, between 08:00 and 20:45. */
export function randomSundayStart(timeZone: string, maxAdvanceDays: number) {
  const sundays = upcomingSundays(timeZone, maxAdvanceDays);
  const date = sundays[randomInt(0, sundays.length)];
  const minutes = 8 * 60 + randomInt(0, 52) * 15;
  const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return { date, time, startsAt: zonedToInstant(date, time, timeZone) };
}

export function bookingPayload(input: {
  serviceId: string;
  barberId: string;
  startsAt: Date | string;
  customer?: ReturnType<typeof customer>;
  idempotencyKey?: string;
  website?: string;
}) {
  return {
    serviceId: input.serviceId,
    barberId: input.barberId,
    startsAt: typeof input.startsAt === "string" ? input.startsAt : input.startsAt.toISOString(),
    customer: input.customer ?? customer(),
    idempotencyKey: input.idempotencyKey ?? randomUUID(),
    ...(input.website !== undefined ? { website: input.website } : {}),
  };
}
