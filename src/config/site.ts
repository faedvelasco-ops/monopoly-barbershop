/**
 * Business data shown on the public site.
 * Every value marked PLACEHOLDER must be replaced with data supplied by the
 * client before going to production (docs/OPEN_QUESTIONS.md #18–#21).
 */
export const siteConfig = {
  /** PLACEHOLDER — commercial name pending (OPEN_QUESTIONS #18). */
  name: "Barbería Studio",
  shortName: "Barbería",
  /** PLACEHOLDER — tagline pending client approval. */
  tagline: "Cortes de precisión. Experiencia premium.",
  description:
    "Reserva tu corte en línea en minutos. Servicios de barbería con atención personalizada.",
  /** PLACEHOLDER — IANA time zone pending (OPEN_QUESTIONS #27). */
  timeZone: "America/Mexico_City",
  locale: "es",
  /** PLACEHOLDER — currency and number format follow the business country. */
  currency: "MXN",
  numberLocale: "es-MX",
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: readonly NavItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Servicios", href: "/servicios" },
  { label: "Barberos", href: "/barberos" },
  { label: "Contacto", href: "/contacto" },
];

export const bookingCta: NavItem = { label: "Reservar cita", href: "/reservar" };
