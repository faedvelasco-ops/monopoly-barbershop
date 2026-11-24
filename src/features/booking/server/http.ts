import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { BookingError } from "./errors";

const NO_STORE = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Field errors keyed by dotted path, e.g. `customer.phone`. */
export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export function errorResponse(error: unknown) {
  if (error instanceof BookingError) {
    return json({ error: { code: error.code, message: error.message, fields: error.fieldErrors } }, error.status);
  }
  if (error instanceof RangeError) {
    return json({ error: { code: "invalid_request", message: "Revisa los datos." } }, 422);
  }
  console.error("[booking] unexpected error", error instanceof Error ? error.message : error);
  return json({ error: { code: "internal_error", message: "Algo salió mal. Inténtalo de nuevo." } }, 500);
}
