import "server-only";
import { addDays, zonedToInstant } from "@/features/availability/local-time";
import { getAvailableSlots, isBookableDate } from "@/features/availability/slots";
import type { BookingRules, Interval, LocalDate, OpeningWindow } from "@/features/availability/types";
import { toOpeningWindow } from "@/features/catalog/queries";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { BookingError } from "./errors";

export interface BookingSettings extends BookingRules {
  timeZone: string;
  autoConfirm: boolean;
  allowAnyBarber: boolean;
}

export interface OfferedSlot {
  start: Date;
  end: Date;
  /** Barbers free for this slot, in display order. Never sent to the client. */
  barberIds: string[];
}

type Db = ReturnType<typeof createAdminClient>;

export async function getBookingSettings(db: Db = createAdminClient()): Promise<BookingSettings> {
  const { data, error } = await db.from("booking_settings").select("*").eq("id", true).single();
  if (error) throw new Error(`Failed to load booking settings: ${error.message}`);
  return {
    timeZone: data.time_zone,
    slotStepMinutes: data.slot_step_minutes,
    bufferMinutes: data.buffer_minutes,
    minAdvanceMinutes: data.min_advance_minutes,
    maxAdvanceDays: data.max_advance_days,
    autoConfirm: data.auto_confirm,
    allowAnyBarber: data.allow_any_barber,
  };
}

interface Params {
  serviceId: string;
  barber: "any" | string;
  date: LocalDate;
  now: Date;
  db?: Db;
  settings?: BookingSettings;
}

/**
 * Slots for one service on one business day, for a chosen barber or for any
 * active barber. Server-only: it reads appointments via the privileged client
 * (busy intervals only — no personal data leaves this function).
 */
export async function computeAvailability({ serviceId, barber, date, now, db = createAdminClient(), settings }: Params) {
  const rules = settings ?? (await getBookingSettings(db));

  if (barber === "any" && !rules.allowAnyBarber) {
    throw new BookingError("invalid_request", "Elige un barbero.");
  }

  const { data: service } = await db
    .from("services")
    .select("id, duration_minutes")
    .eq("id", serviceId)
    .eq("active", true)
    .maybeSingle();
  if (!service) throw new BookingError("service_unavailable", "Ese servicio no está disponible.");

  let barbersQuery = db.from("barbers").select("id").eq("active", true).order("sort_order").order("display_name");
  if (barber !== "any") barbersQuery = barbersQuery.eq("id", barber);
  const { data: barbers, error: barbersError } = await barbersQuery;
  if (barbersError) throw new Error(barbersError.message);
  if (barbers.length === 0) throw new BookingError("barber_unavailable", "Ese barbero no está disponible.");

  const empty = { timeZone: rules.timeZone, date, slots: [] as OfferedSlot[] };
  // Validates the date format too (throws RangeError on garbage).
  if (!isBookableDate(date, now, rules.timeZone, rules)) return empty;

  const barberIds = barbers.map((b) => b.id);
  const [hoursResult, busyResult] = await Promise.all([
    db.from("opening_hours").select("barber_id, weekday, opens_at, closes_at"),
    db.rpc("get_busy_intervals", {
      p_barber_ids: barberIds,
      // One extra day each side covers buffers and appointments crossing midnight.
      p_from: zonedToInstant(addDays(date, -1), "00:00", rules.timeZone).toISOString(),
      p_to: zonedToInstant(addDays(date, 2), "00:00", rules.timeZone).toISOString(),
    }),
  ]);
  if (hoursResult.error) throw new Error(hoursResult.error.message);
  if (busyResult.error) throw new Error(busyResult.error.message);

  const businessHours = hoursResult.data.filter((h) => h.barber_id === null).map(toOpeningWindow);
  const hoursFor = (id: string): OpeningWindow[] => {
    const own = hoursResult.data.filter((h) => h.barber_id === id);
    return own.length > 0 ? own.map(toOpeningWindow) : businessHours;
  };
  const busyFor = (id: string): Interval[] =>
    busyResult.data
      .filter((b) => b.barber_id === id)
      .map((b) => ({ start: new Date(b.starts_at), end: new Date(b.ends_at) }));

  const byStart = new Map<number, OfferedSlot>();
  for (const id of barberIds) {
    const slots = getAvailableSlots({
      date,
      timeZone: rules.timeZone,
      durationMinutes: service.duration_minutes,
      openingHours: hoursFor(id),
      busy: busyFor(id),
      rules,
      now,
    });
    for (const slot of slots) {
      const key = slot.start.getTime();
      const existing = byStart.get(key);
      if (existing) existing.barberIds.push(id);
      else byStart.set(key, { ...slot, barberIds: [id] });
    }
  }

  return {
    timeZone: rules.timeZone,
    date,
    slots: [...byStart.values()].sort((a, b) => a.start.getTime() - b.start.getTime()),
  };
}
