/**
 * Business data shown on the public site.
 * Every value marked PLACEHOLDER must be replaced with data supplied by the
 * client before going to production (docs/OPEN_QUESTIONS.md #18–#21).
 */
import type { ContactInfo } from "@/features/catalog/types";

export const siteConfig = {
  /** PLACEHOLDER — commercial name pending (OPEN_QUESTIONS #18). */
  name: "Barbería Studio",
  shortName: "Barbería",
  /** PLACEHOLDER — tagline pending client approval. */
  tagline: "Cortes de precisión. Experiencia premium.",
  description:
    "Reserva tu corte en línea en minutos. Servicios de barbería con atención personalizada.",
  locale: "es",
  /** PLACEHOLDER — currency and number format follow the business country. */
  currency: "MXN",
  numberLocale: "es-MX",
  /** PLACEHOLDER — default country calling code for phones typed without one. */
  defaultCallingCode: "52",
  /** PLACEHOLDER — contact data pending (OPEN_QUESTIONS #21). */
  contact: {
    addressLines: ["Calle Ejemplo 123", "Colonia Centro, Ciudad"],
    mapsQuery: "Calle Ejemplo 123, Colonia Centro",
    phone: "+52 55 0000 0000",
    whatsapp: "525500000000",
    instagram: "barberia.ejemplo",
  } satisfies ContactInfo,
  // The business time zone and booking rules live in the database
  // (public.booking_settings), not here.
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: readonly NavItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Servicios", href: "/servicios" },
  { label: "Barberos", href: "/barberos" },
  { label: "Contacto", href: "/contacto" },
];

export const bookingCta: NavItem = { label: "Reservar cita", href: "/reservar" };
