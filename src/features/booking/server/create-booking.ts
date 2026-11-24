import "server-only";
import { siteConfig } from "@/config/site";
import { localDateOf } from "@/features/availability/local-time";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { normalizePhone } from "../phone";
import type { BookingRequest } from "../schemas";
import { computeAvailability, getBookingSettings } from "./availability";
import { BookingError } from "./errors";

export interface BookingResult {
  created: boolean;
  appointment: {
    id: string;
    status: "pending" | "confirmed" | "cancelled" | "completed";
    startsAt: string;
    endsAt: string;
    timeZone: string;
    barber: { id: string; name: string };
    service: { id: string; name: string; durationMinutes: number; priceCents: number };
  };
}

type Db = ReturnType<typeof createAdminClient>;

/**
 * Two layers, on purpose:
 *  1. Business rules (opening hours, advance window, blocks) are checked here
 *     with the same engine that produced the slots the customer saw.
 *  2. The atomic guarantees (no overlap, idempotency) are enforced by
 *     public.create_booking and the exclusion constraint. Step 1 passing does
 *     not mean the slot is still free; step 2 is the authority.
 */
export async function createBooking(request: BookingRequest, now = new Date()): Promise<BookingResult> {
  const db = createAdminClient();

  const replay = await findByIdempotencyKey(db, request.idempotencyKey);
  if (replay) return replay;

  const phone = normalizePhone(request.customer.phone, siteConfig.defaultCallingCode);
  if (!phone) {
    throw new BookingError("invalid_request", "Revisa los datos.", { "customer.phone": ["Teléfono inválido"] });
  }

  const startsAt = new Date(request.startsAt);
  if (startsAt <= now) throw new BookingError("past_start", "Ese horario ya pasó. Elige otro.");

  const settings = await getBookingSettings(db);
  const { slots } = await computeAvailability({
    serviceId: request.serviceId,
    barber: request.barberId,
    date: localDateOf(startsAt, settings.timeZone),
    now,
    db,
    settings,
  });
  const offered = slots.find((slot) => slot.start.getTime() === startsAt.getTime());
  if (!offered) return (await findByIdempotencyKey(db, request.idempotencyKey)) ?? slotUnavailable();

  const { data, error } = await db.rpc("create_booking", {
    p_service_id: request.serviceId,
    p_barber_ids: offered.barberIds,
    p_starts_at: startsAt.toISOString(),
    p_customer_name: request.customer.name,
    p_customer_phone: phone,
    p_customer_email: request.customer.email ?? "",
    p_idempotency_key: request.idempotencyKey,
  });

  if (error) {
    if (error.message === "slot_taken" || error.message === "too_soon") {
      return (await findByIdempotencyKey(db, request.idempotencyKey)) ?? slotUnavailable();
    }
    if (error.message === "service_unavailable") {
      throw new BookingError("service_unavailable", "Ese servicio no está disponible.");
    }
    throw new Error(`create_booking failed: ${error.code} ${error.message}`);
  }

  const [row] = data;
  return toResult(db, row.appointment_id, row.created, settings.timeZone);
}

function slotUnavailable(): never {
  throw new BookingError("slot_unavailable", "Ese horario acaba de ocuparse. Elige otro, por favor.");
}

async function findByIdempotencyKey(db: Db, key: string): Promise<BookingResult | null> {
  const { data } = await db.from("appointments").select("id").eq("idempotency_key", key).maybeSingle();
  if (!data) return null;
  const settings = await getBookingSettings(db);
  return toResult(db, data.id, false, settings.timeZone);
}

async function toResult(db: Db, appointmentId: string, created: boolean, timeZone: string): Promise<BookingResult> {
  const { data, error } = await db
    .from("appointments")
    .select("id, status, starts_at, ends_at, service_name, price_cents, barber:barbers(id, display_name), service:services(id, duration_minutes)")
    .eq("id", appointmentId)
    .single();
  if (error) throw new Error(`Failed to load appointment: ${error.message}`);

  return {
    created,
    appointment: {
      id: data.id,
      status: data.status,
      startsAt: new Date(data.starts_at).toISOString(),
      endsAt: new Date(data.ends_at).toISOString(),
      timeZone,
      barber: { id: data.barber.id, name: data.barber.display_name },
      service: {
        id: data.service.id,
        name: data.service_name,
        durationMinutes: data.service.duration_minutes,
        priceCents: data.price_cents,
      },
    },
  };
}
