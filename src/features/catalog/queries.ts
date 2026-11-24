import type { OpeningWindow } from "@/features/availability/types";
import {
  placeholderBarbers,
  placeholderBusinessHours,
  placeholderContact,
  placeholderServices,
} from "./placeholder-data";
import type { Barber, ContactInfo, Service } from "./types";

/*
 * Read model for the public site. Async on purpose: Sprint 2 swaps the
 * placeholder arrays for Supabase queries without touching the pages.
 */

export async function getActiveServices(): Promise<Service[]> {
  return placeholderServices.filter((service) => service.active);
}

export async function getFeaturedServices(): Promise<Service[]> {
  return (await getActiveServices()).filter((service) => service.featured);
}

export async function getActiveBarbers(): Promise<Barber[]> {
  return placeholderBarbers.filter((barber) => barber.active);
}

export async function getBusinessHours(): Promise<OpeningWindow[]> {
  return placeholderBusinessHours;
}

export async function getContactInfo(): Promise<ContactInfo> {
  return placeholderContact;
}
