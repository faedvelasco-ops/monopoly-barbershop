import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getAdminAccess } from "@/features/admin/auth";
import { AccessDenied } from "@/features/admin/components/access-denied";
import { StatusActions } from "@/features/admin/components/status-actions";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { getAgenda, getBarberOptions, getTimeZone } from "@/features/admin/queries";
import { allowedNextStatuses, countLabel } from "@/features/admin/status";
import { addDays, localDateOf, parseLocalDate } from "@/features/availability/local-time";
import { formatLongDate, formatTime } from "@/features/booking/format";
import { formatPrice } from "@/features/catalog/format";

export const metadata: Metadata = { title: "Agenda" };

export default function AgendaPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Container className="pt-8 lg:pt-12">
      <Suspense fallback={<AgendaSkeleton />}>
        <Agenda searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function validDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    parseLocalDate(value);
    return value;
  } catch {
    return null;
  }
}

async function Agenda({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const access = await getAdminAccess();
  if (access.status === "forbidden") return <AccessDenied email={access.email} />;
  const { db } = access;

  const params = await searchParams;
  const timeZone = await getTimeZone(db);
  const now = new Date();
  const today = localDateOf(now, timeZone);
  const date = validDate(params.fecha) ?? today;
  const barberOptions = await getBarberOptions(db);
  const barberId = typeof params.barbero === "string" && barberOptions.some((b) => b.id === params.barbero) ? params.barbero : undefined;
  const items = await getAgenda(db, { date, barberId, timeZone });

  const href = (d: string) => `/admin?${new URLSearchParams({ fecha: d, ...(barberId ? { barbero: barberId } : {}) })}`;
  const active = items.filter((i) => i.status !== "cancelled");
  const counts = (["pending", "confirmed", "completed", "cancelled"] as const)
    .map((s) => ({ status: s, n: items.filter((i) => i.status === s).length }))
    .filter((c) => c.n > 0);

  return (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs tracking-[0.3em] text-accent uppercase">Agenda</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight first-letter:uppercase sm:text-4xl">{formatLongDate(date)}</h1>
          <p className="mt-2 text-sm text-muted" aria-live="polite">
            {active.length === 1 ? "1 cita activa" : `${active.length} citas activas`}
            {counts.length > 0 && ` · ${counts.map((c) => countLabel(c.status, c.n)).join(" · ")}`}
          </p>
        </div>

        <nav aria-label="Cambiar de día" className="flex items-center gap-2">
          <Link href={href(addDays(date, -1))} className="min-h-10 rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
            ← Anterior
          </Link>
          {date !== today && (
            <Link href={href(today)} className="min-h-10 rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
              Hoy
            </Link>
          )}
          <Link href={href(addDays(date, 1))} className="min-h-10 rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
            Siguiente →
          </Link>
        </nav>
      </div>

      {/* Plain GET form: works without JavaScript and keeps the state in the URL. */}
      <form action="/admin" className="mt-6 grid gap-3 rounded-2xl border border-line/70 bg-surface p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="fecha" className="mb-1 block text-xs text-muted">
            Fecha
          </label>
          <input
            id="fecha"
            name="fecha"
            type="date"
            defaultValue={date}
            className="min-h-11 w-full rounded-xl border border-line bg-canvas px-3 text-fg [color-scheme:dark]"
          />
        </div>
        <div>
          <label htmlFor="barbero" className="mb-1 block text-xs text-muted">
            Barbero
          </label>
          <select
            id="barbero"
            name="barbero"
            defaultValue={barberId ?? ""}
            className="min-h-11 w-full rounded-xl border border-line bg-canvas px-3 text-fg"
          >
            <option value="">Todos</option>
            {barberOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="min-h-11 rounded-full bg-accent px-6 text-sm font-medium text-on-accent hover:bg-accent-strong">
          Ver agenda
        </button>
      </form>

      {items.length === 0 ? (
        <p role="status" className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center text-muted">
          No hay citas para este día{barberId ? " con este barbero" : ""}.
        </p>
      ) : (
        <ol aria-label="Citas del día" className="mt-8 grid gap-3">
          {items.map((item) => {
            const time = formatTime(item.startsAt, timeZone);
            const headingId = `cita-${item.id}`;
            return (
              <li key={item.id}>
                <article
                  aria-labelledby={headingId}
                  className="grid gap-3 rounded-2xl border border-line/70 bg-surface p-4 sm:grid-cols-[6rem_1fr_auto] sm:items-center sm:gap-6 sm:p-5"
                >
                  <p className="font-display text-2xl tabular-nums">
                    {time}
                    <span className="block font-sans text-xs text-subtle">hasta {formatTime(item.endsAt, timeZone)}</span>
                  </p>
                  <div className="min-w-0">
                    <h2 id={headingId} className="flex flex-wrap items-center gap-2 font-medium">
                      <span className="sr-only">{time} · </span>
                      <span className="truncate">{item.customer.name}</span>
                      <StatusBadge status={item.status} />
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {item.serviceName} · {item.barber.name} ·{" "}
                      {formatPrice(item.priceCents, siteConfig.currency, siteConfig.numberLocale)}
                    </p>
                    <p className="mt-1 text-sm">
                      <a href={`tel:${item.customer.phone}`} className="text-muted underline decoration-line underline-offset-4 hover:text-fg">
                        {item.customer.phone}
                      </a>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <StatusActions
                      appointmentId={item.id}
                      allowed={allowedNextStatuses(item.status, item.startsAt, now)}
                      context={`${time} ${item.customer.name}`} compact />
                    <Link
                      href={`/admin/citas/${item.id}`}
                      className="min-h-10 rounded-full px-3 py-2 text-sm text-accent underline-offset-4 hover:underline"
                      aria-label={`Ver detalle · ${time} ${item.customer.name}`}
                    >
                      Detalle
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

function AgendaSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-3">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-surface" />
      <div className="h-20 animate-pulse rounded-2xl bg-surface" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
      ))}
    </div>
  );
}
