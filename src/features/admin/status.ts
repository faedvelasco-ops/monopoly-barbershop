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

export const ACTION_LABEL: Partial<Record<AppointmentStatus, string>> = {
  confirmed: "Confirmar",
  completed: "Marcar completada",
  cancelled: "Cancelar cita",
};
