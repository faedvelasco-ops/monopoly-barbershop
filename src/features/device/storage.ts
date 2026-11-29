"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * Client data kept ONLY on this device (decision D-018).
 * There are no customer accounts yet, so "Mis citas" and "Perfil" work from
 * what this browser saved: the real responses of POST /api/bookings and the
 * contact details the customer chose to remember. Nothing here is sent
 * anywhere; a booking's later status changes are not reflected.
 */
const APPOINTMENTS_KEY = "barberia:citas:v1";
const PROFILE_KEY = "barberia:perfil:v1";
const MAX_APPOINTMENTS = 50;

const appointmentSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "confirmed", "cancelled", "completed"]),
  startsAt: z.string(),
  endsAt: z.string(),
  timeZone: z.string(),
  barber: z.object({ id: z.string(), name: z.string() }),
  service: z.object({ id: z.string(), name: z.string(), durationMinutes: z.number(), priceCents: z.number() }),
  savedAt: z.string(),
});
export type DeviceAppointment = z.infer<typeof appointmentSchema>;

const profileSchema = z.object({ name: z.string(), phone: z.string(), email: z.string() });
export type DeviceProfile = z.infer<typeof profileSchema>;

/** Server render / before hydration: the device hasn't been read yet. */
export const NOT_LOADED = Symbol("not-loaded");

const listeners = new Set<() => void>();
function emit() {
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === APPOINTMENTS_KEY || event.key === PROFILE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private mode / blocked storage: behave as empty
  }
}
function writeRaw(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // storage unavailable: the app keeps working without remembering
  }
  emit();
}

// useSyncExternalStore needs referentially stable snapshots: cache by raw string.
const cache = new Map<string, { raw: string | null; value: unknown }>();
function snapshot<T>(key: string, parse: (raw: string | null) => T): T {
  const raw = readRaw(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  const value = parse(raw);
  cache.set(key, { raw, value });
  return value;
}

function parseAppointments(raw: string | null): DeviceAppointment[] {
  if (!raw) return [];
  try {
    const parsed = z.array(appointmentSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}
function parseProfile(raw: string | null): DeviceProfile | null {
  if (!raw) return null;
  try {
    const parsed = profileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function useDeviceAppointments(): DeviceAppointment[] | typeof NOT_LOADED {
  return useSyncExternalStore<DeviceAppointment[] | typeof NOT_LOADED>(
    subscribe,
    () => snapshot(APPOINTMENTS_KEY, parseAppointments),
    () => NOT_LOADED,
  );
}

export function useDeviceProfile(): DeviceProfile | null | typeof NOT_LOADED {
  return useSyncExternalStore<DeviceProfile | null | typeof NOT_LOADED>(
    subscribe,
    () => snapshot(PROFILE_KEY, parseProfile),
    () => NOT_LOADED,
  );
}

/** Stores the confirmation returned by the existing booking API (replaces an entry with the same id). */
export function saveDeviceAppointment(appointment: Omit<DeviceAppointment, "savedAt">) {
  const current = parseAppointments(readRaw(APPOINTMENTS_KEY)).filter((a) => a.id !== appointment.id);
  const next = [{ ...appointment, savedAt: new Date().toISOString() }, ...current].slice(0, MAX_APPOINTMENTS);
  writeRaw(APPOINTMENTS_KEY, JSON.stringify(next));
}

export function saveDeviceProfile(profile: DeviceProfile) {
  writeRaw(PROFILE_KEY, JSON.stringify(profile));
}

export function clearDeviceData() {
  writeRaw(APPOINTMENTS_KEY, null);
  writeRaw(PROFILE_KEY, null);
}

/** Upcoming (not cancelled, not finished) first-to-last, then history newest-first. */
export function splitAppointments(appointments: DeviceAppointment[], now: Date) {
  const upcoming = appointments
    .filter((a) => a.status !== "cancelled" && Date.parse(a.endsAt) > now.getTime())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const history = appointments
    .filter((a) => !upcoming.includes(a))
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));
  return { upcoming, history };
}
