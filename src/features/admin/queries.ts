import "server-only";
import { addDays, zonedToInstant } from "@/features/availability/local-time";
import type { LocalDate } from "@/features/availability/types";
import type { createSessionClient } from "@/lib/supabase/session-client";
import type { AppointmentStatus } from "./status";

type Db = Awaited<ReturnType<typeof createSessionClient>>;

export interface AgendaItem {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  serviceName: string;
  priceCents: number;
  barber: { id: string; name: string };
  customer: { name: string; phone: string };
}

/** All queries use the admin's own session: RLS (is_admin) is what grants access. */
export async function getTimeZone(db: Db): Promise<string> {
  const { data, error } = await db.from("booking_settings").select("time_zone").eq("id", true).single();
  if (error) throw new Error(`Failed to load settings: ${error.message}`);
  return data.time_zone;
}

export async function getAgenda(db: Db, { date, barberId, timeZone }: { date: LocalDate; barberId?: string; timeZone: string }) {
  let query = db
    .from("appointments")
    // Name comes from the appointment snapshot (DC-01); the phone is the customer identity.
    .select("id, starts_at, ends_at, status, service_name, price_cents, customer_name, barber:barbers(id, display_name), customer:customers(phone)")
    .gte("starts_at", zonedToInstant(date, "00:00", timeZone).toISOString())
    .lt("starts_at", zonedToInstant(addDays(date, 1), "00:00", timeZone).toISOString())
    .order("starts_at");
  if (barberId) query = query.eq("barber_id", barberId);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load agenda: ${error.message}`);

  return data.map(
    (row): AgendaItem => ({
      id: row.id,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      status: row.status,
      serviceName: row.service_name,
      priceCents: row.price_cents,
      barber: { id: row.barber.id, name: row.barber.display_name },
      customer: { name: row.customer_name, phone: row.customer.phone },
    }),
  );
}

export async function getBarberOptions(db: Db) {
  const { data, error } = await db.from("barbers").select("id, display_name, active").order("sort_order").order("display_name");
  if (error) throw new Error(`Failed to load barbers: ${error.message}`);
  return data.map((b) => ({ id: b.id, name: b.active ? b.display_name : `${b.display_name} (inactivo)` }));
}

export async function getAppointmentDetail(db: Db, id: string) {
  const { data, error } = await db
    .from("appointments")
    .select(
      "id, starts_at, ends_at, status, service_name, price_cents, customer_name, customer_email, created_at, barber:barbers(id, display_name), customer:customers(phone), events:appointment_events(id, event_type, new_values, created_at)",
    )
    .eq("id", id)
    .order("created_at", { referencedTable: "appointment_events", ascending: true })
    .maybeSingle();
  if (error) throw new Error(`Failed to load appointment: ${error.message}`);
  return data;
}
