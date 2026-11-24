import type { NextRequest } from "next/server";
import { availabilityQuerySchema } from "@/features/booking/schemas";
import { computeAvailability } from "@/features/booking/server/availability";
import { errorResponse, fieldErrors, json } from "@/features/booking/server/http";

/**
 * GET /api/availability?service=<uuid>&barber=<uuid|any>&date=YYYY-MM-DD
 * Offered start times. Informational only: POST /api/bookings re-validates.
 */
export async function GET(request: NextRequest) {
  const parsed = availabilityQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return json({ error: { code: "invalid_request", message: "Revisa los datos.", fields: fieldErrors(parsed.error) } }, 422);
  }

  try {
    const { date, timeZone, slots } = await computeAvailability({ ...parsed.data, serviceId: parsed.data.service, now: new Date() });
    return json({
      date,
      timeZone,
      slots: slots.map((slot) => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        time: new Intl.DateTimeFormat("es", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(slot.start),
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
