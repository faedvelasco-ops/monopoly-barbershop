import "server-only";
import { connection } from "next/server";
import type { OpeningWindow } from "@/features/availability/types";
import { toOpeningWindow } from "@/features/catalog/queries";
import type { Service } from "@/features/catalog/types";
import { createPublicClient } from "@/lib/supabase/public-client";
import { getBookingSettings } from "./availability";

export interface BookingBarber {
  id: string;
  name: string;
  role: string;
  /** Effective weekly schedule: own rows if any, otherwise business hours. */
  hours: OpeningWindow[];
}

export interface BookingPageData {
  services: Service[];
  barbers: BookingBarber[];
  settings: { timeZone: string; maxAdvanceDays: number; allowAnyBarber: boolean };
}

/**
 * Fresh (uncached) data for the booking flow: a barber deactivated a minute
 * ago must not be bookable. Only public fields reach the client.
 */
export async function getBookingPageData(): Promise<BookingPageData> {
  await connection();
  const db = createPublicClient();

  const [services, barbers, hours, settings] = await Promise.all([
    db
      .from("services")
      .select("id, slug, name, description, price_cents, duration_minutes, active, featured")
      .eq("active", true)
      .order("sort_order")
      .order("name"),
    db.from("barbers").select("id, display_name, role_title").eq("active", true).order("sort_order").order("display_name"),
    db.from("opening_hours").select("barber_id, weekday, opens_at, closes_at"),
    getBookingSettings(),
  ]);
  for (const result of [services, barbers, hours]) {
    if (result.error) throw new Error(`Failed to load booking data: ${result.error.message}`);
  }

  const businessHours = hours.data!.filter((h) => h.barber_id === null).map(toOpeningWindow);

  return {
    services: services.data!.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      priceCents: row.price_cents,
      durationMinutes: row.duration_minutes,
      active: row.active,
      featured: row.featured,
    })),
    barbers: barbers.data!.map((row) => {
      const own = hours.data!.filter((h) => h.barber_id === row.id).map(toOpeningWindow);
      return { id: row.id, name: row.display_name, role: row.role_title, hours: own.length > 0 ? own : businessHours };
    }),
    settings: {
      timeZone: settings.timeZone,
      maxAdvanceDays: settings.maxAdvanceDays,
      allowAnyBarber: settings.allowAnyBarber,
    },
  };
}
