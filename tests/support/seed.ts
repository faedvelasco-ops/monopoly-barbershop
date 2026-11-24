import { query } from "./db";

/** Seeded catalog (supabase/seed.sql), read from the DB so tests never hard-code it. */
export async function getSeedServices() {
  return query<{ id: string; slug: string; name: string; price_cents: number; duration_minutes: number; active: boolean; featured: boolean }>(
    "select id, slug, name, price_cents, duration_minutes, active, featured from services where slug not like 'e2e-%' order by sort_order",
  );
}

export async function getSeedBarbers() {
  return query<{ id: string; slug: string; display_name: string; active: boolean }>(
    "select id, slug, display_name, active from barbers where slug not like 'e2e-%' order by sort_order",
  );
}

export async function getSeedService(slug: string) {
  const [service] = (await getSeedServices()).filter((s) => s.slug === slug);
  if (!service) throw new Error(`Seed service "${slug}" not found — did the seed change?`);
  return service;
}

export async function getBookingSettings() {
  const [row] = await query<{ time_zone: string; min_advance_minutes: number; max_advance_days: number; buffer_minutes: number }>(
    "select time_zone, min_advance_minutes, max_advance_days, buffer_minutes from booking_settings",
  );
  return row;
}
