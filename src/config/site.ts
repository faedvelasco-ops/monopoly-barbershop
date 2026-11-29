/**
 * Business data shown on the public site.
 * Every value marked PLACEHOLDER must be replaced with data supplied by the
 * client before going to production (docs/OPEN_QUESTIONS.md #18–#21).
 */
import type { ContactInfo } from "@/features/catalog/types";

export const siteConfig = {
  /** Commercial name confirmed by the client (OPEN_QUESTIONS #18). */
  name: "Monopoly's Barbershop",
  /** Client-supplied logo: public/icons/Monopolys logo.jpeg minus its stray grey last pixel row. */
  logo: { src: "/brand/monopoly-logo.jpg", width: 554, height: 552 },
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
  /** Contact data from the client (OPEN_QUESTIONS #21). */
  contact: {
    addressLines: ["Av. Francisco Silva Romero 90, San Juan", "45500 San Pedro Tlaquepaque, Jal."],
    mapsQuery: "Monopoly's Barbershop, Av. Francisco Silva Romero 90, San Juan, 45500 San Pedro Tlaquepaque, Jal.",
    phone: "+52 33 3385 1597",
    /** Same number as the phone, confirmed by the client. */
    whatsapp: "523333851597",
    instagram: "monopolybarbershopp",
  } satisfies ContactInfo,
  // The business time zone and booking rules live in the database
  // (public.booking_settings), not here.
} as const;

// App navigation lives in src/components/app/app-nav.tsx (APP_NAV).
