import { bookingRequestSchema } from "@/features/booking/schemas";
import { createBooking } from "@/features/booking/server/create-booking";
import { errorResponse, fieldErrors, json } from "@/features/booking/server/http";

/**
 * POST /api/bookings
 * 201 created · 200 idempotent replay · 409 slot taken · 422 invalid
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: { code: "invalid_request", message: "Cuerpo JSON inválido." } }, 400);
  }

  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: { code: "invalid_request", message: "Revisa los datos.", fields: fieldErrors(parsed.error) } }, 422);
  }

  try {
    const result = await createBooking(parsed.data);
    return json(result, result.created ? 201 : 200);
  } catch (error) {
    return errorResponse(error);
  }
}
