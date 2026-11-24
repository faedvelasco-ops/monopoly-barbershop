import type { BookingResult } from "./server/create-booking";

export interface SlotDto {
  start: string;
  end: string;
  time: string;
}

export interface ApiError {
  code: string;
  message: string;
  fields?: Record<string, string[]>;
}

export type SubmitOutcome =
  | { kind: "success"; result: BookingResult }
  | { kind: "slot_unavailable"; message: string }
  | { kind: "invalid"; message: string; fields: Record<string, string[]> }
  | { kind: "network" }
  | { kind: "error"; message: string };

export async function fetchSlots(
  params: { service: string; barber: string; date: string },
  signal?: AbortSignal,
): Promise<SlotDto[]> {
  const response = await fetch(`/api/availability?${new URLSearchParams(params)}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`availability ${response.status}`);
  return (await response.json()).slots as SlotDto[];
}

export async function submitBooking(payload: unknown): Promise<SubmitOutcome> {
  let response: Response;
  try {
    response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { kind: "network" };
  }

  const body = await response.json().catch(() => null);
  if (response.ok && body) return { kind: "success", result: body as BookingResult };

  const error = (body?.error ?? {}) as Partial<ApiError>;
  const message = error.message ?? "Algo salió mal. Inténtalo de nuevo.";
  if (response.status === 409) return { kind: "slot_unavailable", message };
  if (response.status === 422 && error.fields) return { kind: "invalid", message, fields: error.fields };
  return { kind: "error", message };
}
