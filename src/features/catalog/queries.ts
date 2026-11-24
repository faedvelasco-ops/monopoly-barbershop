import { cacheLife, cacheTag } from "next/cache";
import type { OpeningWindow, Weekday } from "@/features/availability/types";
import { createPublicClient } from "@/lib/supabase/public-client";
import type { Barber, Service } from "./types";

/*
 * Public read model. Uses the anonymous client, so RLS decides what is
 * visible (active rows only). Cached and tagged so admin edits can call
 * revalidateTag(CATALOG_TAG).
 */
export const CATALOG_TAG = "catalog";

export async function getActiveServices(): Promise<Service[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const { data, error } = await createPublicClient()
    .from("services")
    .select("id, slug, name, description, price_cents, duration_minutes, active, featured")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Failed to load services: ${error.message}`);

  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    durationMinutes: row.duration_minutes,
    active: row.active,
    featured: row.featured,
  }));
}

export async function getFeaturedServices(): Promise<Service[]> {
  return (await getActiveServices()).filter((service) => service.featured);
}

export async function getActiveBarbers(): Promise<Barber[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const { data, error } = await createPublicClient()
    .from("barbers")
    .select("id, slug, display_name, role_title, bio, specialties, active")
    .eq("active", true)
    .order("sort_order")
    .order("display_name");
  if (error) throw new Error(`Failed to load barbers: ${error.message}`);

  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.display_name,
    role: row.role_title,
    bio: row.bio,
    specialties: row.specialties,
    active: row.active,
  }));
}

/** Business-wide opening hours (rows without barber_id). */
export async function getBusinessHours(): Promise<OpeningWindow[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const { data, error } = await createPublicClient()
    .from("opening_hours")
    .select("weekday, opens_at, closes_at")
    .is("barber_id", null);
  if (error) throw new Error(`Failed to load opening hours: ${error.message}`);

  return data.map(toOpeningWindow);
}

export function toOpeningWindow(row: { weekday: number; opens_at: string; closes_at: string }): OpeningWindow {
  return {
    weekday: row.weekday as Weekday,
    // Postgres `time` comes back as HH:mm:ss
    opens: row.opens_at.slice(0, 5),
    closes: row.closes_at.slice(0, 5),
  };
}
