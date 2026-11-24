import { z } from "zod";

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (AAAA-MM-DD)");

/** `barber` is a barber id or the literal "any". */
export const availabilityQuerySchema = z.object({
  service: z.uuid("Servicio inválido"),
  barber: z.union([z.literal("any"), z.uuid("Barbero inválido")]).default("any"),
  date: localDate,
});
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre")
    .max(100, "El nombre es demasiado largo"),
  phone: z.string().trim().min(1, "Escribe tu teléfono").max(30, "Teléfono inválido"),
  email: z
    .union([z.literal(""), z.email("Correo inválido").max(254)])
    .optional()
    .transform((value) => value || null),
});

export const bookingRequestSchema = z.object({
  serviceId: z.uuid("Servicio inválido"),
  barberId: z.union([z.literal("any"), z.uuid("Barbero inválido")]),
  startsAt: z.iso.datetime({ offset: true, error: "Horario inválido" }),
  customer: customerSchema,
  idempotencyKey: z.uuid(),
  /** Honeypot: hidden from humans, bots tend to fill it. Must stay empty. */
  website: z.string().max(0).optional(),
});
export type BookingRequest = z.infer<typeof bookingRequestSchema>;
