import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getAdminAccess } from "@/features/admin/auth";
import { AccessDenied } from "@/features/admin/components/access-denied";
import { StatusActions } from "@/features/admin/components/status-actions";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { getAppointmentDetail, getTimeZone } from "@/features/admin/queries";
import { STATUS_LABEL, allowedNextStatuses, type AppointmentStatus } from "@/features/admin/status";
import { localDateOf } from "@/features/availability/local-time";
import { formatAppointmentDateTime, formatTime } from "@/features/booking/format";
import { formatDuration, formatPrice } from "@/features/catalog/format";

export const metadata: Metadata = { title: "Detalle de cita" };

export default function AppointmentPage({ params }: PageProps<"/admin/citas/[id]">) {
  return (
    <Container className="max-w-3xl pt-8 lg:pt-12">
      <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <AppointmentDetail params={params} />
      </Suspense>
    </Container>
  );
}

async function AppointmentDetail({ params }: Pick<PageProps<"/admin/citas/[id]">, "params">) {
  const access = await getAdminAccess();
  if (access.status === "forbidden") return <AccessDenied email={access.email} />;
  const { db } = access;

  const { id } = await params;
  const appointment = z.uuid().safeParse(id).success ? await getAppointmentDetail(db, id) : null;
  if (!appointment) {
    return (
      <section className="py-16 text-center">
        <h1 className="font-display text-3xl">Cita no encontrada</h1>
        <Link href="/admin" className="mt-6 inline-block text-accent underline underline-offset-4">
          Volver a la agenda
        </Link>
      </section>
    );
  }

  const timeZone = await getTimeZone(db);
  const status = appointment.status as AppointmentStatus;
  const durationMinutes = Math.round((Date.parse(appointment.ends_at) - Date.parse(appointment.starts_at)) / 60_000);
  const day = localDateOf(new Date(appointment.starts_at), timeZone);

  return (
    <article aria-labelledby="detalle-titulo">
      <Link href={`/admin?fecha=${day}`} className="text-sm text-muted hover:text-fg">
        ← Agenda del día
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 id="detalle-titulo" className="font-display text-3xl tracking-tight sm:text-4xl">
          {appointment.customer_name}
        </h1>
        <StatusBadge status={status} />
      </div>
      <p className="mt-2 text-muted first-letter:uppercase">{formatAppointmentDateTime(appointment.starts_at, timeZone)}</p>

      <dl className="mt-8 grid gap-5 rounded-2xl border border-line/70 bg-surface p-5 text-sm sm:grid-cols-2 sm:p-6">
        <Row label="Servicio" value={appointment.service_name} />
        <Row label="Barbero" value={appointment.barber.display_name} />
        <Row label="Duración" value={`${formatDuration(durationMinutes)} (hasta ${formatTime(appointment.ends_at, timeZone)})`} />
        <Row label="Precio" value={formatPrice(appointment.price_cents, siteConfig.currency, siteConfig.numberLocale)} />
        <div>
          <dt className="text-xs tracking-[0.15em] text-subtle uppercase">Teléfono</dt>
          <dd className="mt-1">
            <a href={`tel:${appointment.customer.phone}`} className="underline decoration-line underline-offset-4 hover:decoration-accent">
              {appointment.customer.phone}
            </a>
          </dd>
        </div>
        <Row label="Correo" value={appointment.customer_email ?? "—"} />
      </dl>

      <section aria-labelledby="acciones" className="mt-8">
        <h2 id="acciones" className="mb-3 text-xs tracking-[0.2em] text-subtle uppercase">
          Acciones
        </h2>
        {status === "completed" || status === "cancelled" ? (
          <p className="text-sm text-muted">Esta cita está {STATUS_LABEL[status].toLowerCase()}; no admite más cambios.</p>
        ) : (
          <StatusActions
            appointmentId={appointment.id}
            allowed={allowedNextStatuses(status, appointment.starts_at, new Date())}
            context={appointment.customer_name}
          />
        )}
      </section>

      <section aria-labelledby="historial" className="mt-10">
        <h2 id="historial" className="mb-3 text-xs tracking-[0.2em] text-subtle uppercase">
          Historial
        </h2>
        <ol className="grid gap-2 text-sm">
          {appointment.events.map((event) => {
            const values = (event.new_values ?? {}) as { from?: AppointmentStatus; to?: AppointmentStatus };
            const text =
              event.event_type === "created"
                ? "Reservada en línea"
                : event.event_type === "status_changed" && values.to
                  ? `${values.from ? STATUS_LABEL[values.from] : "?"} → ${STATUS_LABEL[values.to]}`
                  : event.event_type;
            return (
              <li key={event.id} className="flex justify-between gap-4 border-b border-line/50 py-2">
                <span>{text}</span>
                <time dateTime={event.created_at} className="text-subtle tabular-nums">
                  {new Intl.DateTimeFormat("es", { timeZone, dateStyle: "short", timeStyle: "short" }).format(new Date(event.created_at))}
                </time>
              </li>
            );
          })}
        </ol>
      </section>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs tracking-[0.15em] text-subtle uppercase">{label}</dt>
      <dd className="mt-1 text-fg">{value}</dd>
    </div>
  );
}
