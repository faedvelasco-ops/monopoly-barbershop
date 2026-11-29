import { CalendarIcon, ClockIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { formatAppointmentDateTime } from "@/features/booking/format";
import { formatDuration, formatPrice } from "@/features/catalog/format";
import { cn } from "@/lib/cn";
import type { DeviceAppointment } from "../storage";

const STATUS_AT_BOOKING: Record<DeviceAppointment["status"], string> = {
  confirmed: "Confirmada",
  pending: "Pendiente de confirmar",
  completed: "Completada",
  cancelled: "Cancelada",
};

export function AppointmentCard({ appointment, muted }: { appointment: DeviceAppointment; muted?: boolean }) {
  const headingId = `cita-${appointment.id}`;
  return (
    <article
      aria-labelledby={headingId}
      className={cn("rounded-(--radius-card) border border-line/70 bg-surface p-5", muted && "opacity-80")}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 id={headingId} className="font-display text-xl tracking-tight">
          {appointment.service.name}
        </h3>
        <span className="shrink-0 rounded-full border border-accent/50 px-2.5 py-0.5 text-xs text-accent">
          {STATUS_AT_BOOKING[appointment.status]}
        </span>
      </div>
      <p className="mt-3 flex items-center gap-2 text-fg first-letter:uppercase">
        <CalendarIcon width={18} height={18} className="shrink-0 text-accent" />
        <span className="first-letter:uppercase">{formatAppointmentDateTime(appointment.startsAt, appointment.timeZone)}</span>
      </p>
      <p className="mt-1.5 flex items-center gap-2 text-sm text-muted">
        <ClockIcon width={18} height={18} className="shrink-0" />
        {formatDuration(appointment.service.durationMinutes)} · {appointment.barber.name} ·{" "}
        {formatPrice(appointment.service.priceCents, siteConfig.currency, siteConfig.numberLocale)}
      </p>
    </article>
  );
}
