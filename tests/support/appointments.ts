import { query } from "./db";

/**
 * Moves an existing appointment so it started 30 minutes ago, keeping its
 * duration and buffer. Lets tests get an "in progress" appointment without
 * inserting rows by hand (the booking API rightly refuses past starts).
 * Only use it on appointments of barbers created by the test.
 */
export async function moveToStartedNow(appointmentId: string) {
  const [row] = await query<{ starts_at: Date }>(
    `update appointments
        set starts_at     = now() - interval '30 minutes',
            ends_at       = now() - interval '30 minutes' + (ends_at - starts_at),
            blocked_until = now() - interval '30 minutes' + (blocked_until - starts_at)
      where id = $1
      returning starts_at`,
    [appointmentId],
  );
  if (!row) throw new Error(`appointment ${appointmentId} not found`);
  return row.starts_at;
}

export async function activeAppointmentsAt(barberId: string, startsAt: Date) {
  return query<{ id: string; status: string }>(
    `select id, status from appointments
      where barber_id = $1 and starts_at = $2 and status <> 'cancelled'`,
    [barberId, startsAt.toISOString()],
  );
}
