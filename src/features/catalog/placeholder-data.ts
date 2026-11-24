/**
 * PLACEHOLDER business data — fictitious, for layout and tests only.
 * Replace with client-supplied data (OPEN_QUESTIONS #3–5, #21) and move to
 * Supabase in Sprint 2. Never present these values as real.
 */
import type { OpeningWindow } from "@/features/availability/types";
import type { Barber, ContactInfo, Service } from "./types";

export const placeholderServices: Service[] = [
  {
    id: "svc-classic",
    slug: "corte-clasico",
    name: "Corte clásico",
    description: "Corte a tijera y máquina con acabado a navaja en nuca y patillas.",
    priceCents: 25_000,
    durationMinutes: 45,
    active: true,
    featured: true,
  },
  {
    id: "svc-fade",
    slug: "fade",
    name: "Fade de precisión",
    description: "Degradado a medida, del bajo al alto, con definición de contornos.",
    priceCents: 28_000,
    durationMinutes: 45,
    active: true,
    featured: true,
  },
  {
    id: "svc-beard",
    slug: "barba",
    name: "Arreglo de barba",
    description: "Perfilado, rebaje y toalla caliente con aceites para barba.",
    priceCents: 18_000,
    durationMinutes: 30,
    active: true,
    featured: false,
  },
  {
    id: "svc-combo",
    slug: "corte-y-barba",
    name: "Corte + barba",
    description: "El servicio completo: corte a elección y arreglo de barba.",
    priceCents: 40_000,
    durationMinutes: 75,
    active: true,
    featured: true,
  },
  {
    id: "svc-shave",
    slug: "afeitado-navaja",
    name: "Afeitado a navaja",
    description: "Afeitado tradicional con toallas calientes y bálsamo calmante.",
    priceCents: 22_000,
    durationMinutes: 40,
    active: true,
    featured: false,
  },
  {
    id: "svc-kids",
    slug: "corte-infantil",
    name: "Corte infantil",
    description: "Para menores de 12 años, con paciencia y buen ambiente.",
    priceCents: 18_000,
    durationMinutes: 30,
    active: true,
    featured: false,
  },
  {
    id: "svc-retired",
    slug: "servicio-inactivo",
    name: "Servicio inactivo",
    description: "Ejemplo de servicio desactivado: nunca debe mostrarse.",
    priceCents: 10_000,
    durationMinutes: 30,
    active: false,
    featured: false,
  },
];

export const placeholderBarbers: Barber[] = [
  {
    id: "brb-a",
    slug: "barbero-a",
    name: "Barbero A",
    role: "Barbero principal",
    bio: "Perfil de ejemplo. Aquí irá una breve presentación del barbero.",
    specialties: ["Clásicos", "Navaja"],
    active: true,
  },
  {
    id: "brb-b",
    slug: "barbero-b",
    name: "Barbero B",
    role: "Especialista en fades",
    bio: "Perfil de ejemplo. Aquí irá una breve presentación del barbero.",
    specialties: ["Fades", "Diseños"],
    active: true,
  },
  {
    id: "brb-c",
    slug: "barbero-c",
    name: "Barbero C",
    role: "Barba y afeitado",
    bio: "Perfil de ejemplo. Aquí irá una breve presentación del barbero.",
    specialties: ["Barba", "Toalla caliente"],
    active: true,
  },
  {
    id: "brb-inactive",
    slug: "barbero-inactivo",
    name: "Barbero inactivo",
    role: "No publicado",
    bio: "Ejemplo de perfil desactivado: nunca debe mostrarse.",
    specialties: [],
    active: false,
  },
];

/** Mon–Fri 10:00–20:00, Sat 09:00–18:00, Sun closed. */
export const placeholderBusinessHours: OpeningWindow[] = [
  ...([1, 2, 3, 4, 5] as const).map((weekday) => ({ weekday, opens: "10:00", closes: "20:00" })),
  { weekday: 6, opens: "09:00", closes: "18:00" },
];

export const placeholderContact: ContactInfo = {
  addressLines: ["Calle Ejemplo 123", "Colonia Centro, Ciudad"],
  mapsQuery: "Calle Ejemplo 123, Colonia Centro",
  phone: "+52 55 0000 0000",
  whatsapp: "525500000000",
  instagram: "barberia.ejemplo",
};
