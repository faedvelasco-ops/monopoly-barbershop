"use client";

import { useActionState, useState } from "react";
import { cn } from "@/lib/cn";
import { setAppointmentStatus, type FormState } from "../actions";
import { ACTION_LABEL, type AppointmentStatus } from "../status";

type Props = {
  appointmentId: string;
  /**
   * Transitions allowed right now, computed on the server with
   * allowedNextStatuses() (time-dependent, so not evaluated in the browser).
   */
  allowed: AppointmentStatus[];
  /** Accessible context, e.g. "10:30 Ana López", so repeated buttons are distinguishable. */
  context: string;
  compact?: boolean;
};

/**
 * Status buttons for one appointment. Cancelling asks for a second click.
 * The server action (and the DB function behind it) re-checks permission and
 * the transition; these buttons only reflect what is currently allowed.
 */
export function StatusActions({ appointmentId, allowed, context, compact }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(setAppointmentStatus, undefined);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const next = allowed;
  if (next.length === 0) return null;

  const button = (target: AppointmentStatus, label: string, tone: "primary" | "danger" | "neutral") => (
    <button
      key={target}
      type="submit"
      name="status"
      value={target}
      disabled={pending}
      aria-label={`${label} · ${context}`}
      className={cn(
        "min-h-10 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50",
        tone === "primary" && "bg-accent text-on-accent hover:bg-accent-strong",
        tone === "neutral" && "border border-line text-fg hover:border-accent",
        tone === "danger" && "border border-red-400/60 text-red-300 hover:bg-red-400/10",
      )}
    >
      {label}
    </button>
  );

  return (
    <form action={action} className={cn("flex flex-wrap items-center gap-2", !compact && "mt-2")}>
      <input type="hidden" name="appointmentId" value={appointmentId} />
      {next
        .filter((s) => s !== "cancelled")
        .map((s) => button(s, ACTION_LABEL[s]!, "primary"))}

      {next.includes("cancelled") &&
        (confirmingCancel ? (
          <>
            {button("cancelled", "Sí, cancelar", "danger")}
            <button
              type="button"
              onClick={() => setConfirmingCancel(false)}
              className="min-h-10 rounded-full px-3 text-sm text-muted hover:text-fg"
            >
              No
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingCancel(true)}
            aria-label={`Cancelar cita · ${context}`}
            className="min-h-10 rounded-full border border-line px-4 text-sm font-medium text-muted transition-colors hover:border-red-400/60 hover:text-red-300"
          >
            Cancelar
          </button>
        ))}

      <span role="status" className="text-sm">
        {state?.error && <span className="text-red-300">{state.error}</span>}
        {pending && <span className="text-muted">Guardando…</span>}
      </span>
    </form>
  );
}
