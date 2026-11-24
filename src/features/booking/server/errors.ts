export type BookingErrorCode =
  | "invalid_request"
  | "service_unavailable"
  | "barber_unavailable"
  | "past_start"
  | "slot_unavailable";

const STATUS: Record<BookingErrorCode, number> = {
  invalid_request: 422,
  service_unavailable: 422,
  barber_unavailable: 422,
  past_start: 422,
  slot_unavailable: 409,
};

/** Expected, user-facing failure. Its message is safe to show. */
export class BookingError extends Error {
  readonly status: number;
  constructor(
    readonly code: BookingErrorCode,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "BookingError";
    this.status = STATUS[code];
  }
}
