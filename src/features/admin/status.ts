export type AppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
};

/** "1 confirmada", "3 confirmadas". */
export function countLabel(status: AppointmentStatus, n: number) {
  const label = STATUS_LABEL[status].toLowerCase();
  return `${n} ${n === 1 ? label : `${label}s`}`;
}

/** Mirrors public.admin_set_appointment_status — the DB is the authority, this only drives the UI. */
export const NEXT_STATUSES: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/**
 * Transitions available right now, including the time rule of
 * admin_set_appointment_status: an appointment can only be completed once it
 * has started (DC-02). Evaluate on the server, where `now` is the request time.
 */
export function allowedNextStatuses(status: AppointmentStatus, startsAt: string | Date, now: Date): AppointmentStatus[] {
  const started = now.getTime() >= new Date(startsAt).getTime();
  return NEXT_STATUSES[status].filter((next) => next !== "completed" || started);
}

export const ACTION_LABEL: Partial<Record<AppointmentStatus, string>> = {
  confirmed: "Confirmar",
  completed: "Marcar completada",
  cancelled: "Cancelar cita",
};
