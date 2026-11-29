"use client";

import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button-link";
import { NOT_LOADED, splitAppointments, useDeviceAppointments, useDeviceProfile } from "../storage";
import { AppointmentCard } from "./appointment-card";

/** "Hola" or "Hola, Ana" — the page h1. Server/first paint shows the generic greeting. */
export function Greeting() {
  const profile = useDeviceProfile();
  const firstName = profile !== NOT_LOADED && profile?.name ? profile.name.trim().split(/\s+/)[0] : null;
  return (
    <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{firstName ? `Hola, ${firstName}` : "Hola"}</h1>
  );
}

/** Next appointment booked from this device, if any (Inicio). */
export function NextAppointment() {
  const appointments = useDeviceAppointments();
  if (appointments === NOT_LOADED) {
    return <div aria-hidden="true" className="h-36 animate-pulse rounded-(--radius-card) bg-surface" />;
  }
  const [next] = splitAppointments(appointments, new Date()).upcoming;

  return (
    <section aria-labelledby="proxima-cita-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="proxima-cita-title" className="text-xs font-medium tracking-[0.2em] text-subtle uppercase">
          Tu próxima cita
        </h2>
        {next && (
          <Link href="/mis-citas" className="flex items-center gap-1 text-sm text-accent">
            Mis citas <ChevronRightIcon width={16} height={16} />
          </Link>
        )}
      </div>
      {next ? (
        <AppointmentCard appointment={next} />
      ) : (
        <div className="rounded-(--radius-card) border border-dashed border-line p-5 text-sm text-muted">
          No tienes citas próximas en este dispositivo.
        </div>
      )}
    </section>
  );
}

/** Upcoming appointments and history saved on this device (Mis citas). */
export function MyAppointments() {
  const appointments = useDeviceAppointments();
  if (appointments === NOT_LOADED) {
    return (
      <div aria-hidden="true" className="grid gap-3">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-(--radius-card) bg-surface" />
        ))}
      </div>
    );
  }
  const { upcoming, history } = splitAppointments(appointments, new Date());

  if (appointments.length === 0) {
    return (
      <div role="status" className="rounded-(--radius-card) border border-dashed border-line p-8 text-center">
        <p className="font-display text-2xl">Aún no tienes citas</p>
        <p className="mt-2 text-sm text-muted">Las citas que reserves desde este dispositivo aparecerán aquí.</p>
        <ButtonLink href="/reservar" className="mt-6">
          Reservar cita
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid gap-10">
      <section aria-labelledby="proximas-title">
        <h2 id="proximas-title" className="mb-3 text-xs font-medium tracking-[0.2em] text-subtle uppercase">
          Próximas
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted">No tienes citas próximas.</p>
        ) : (
          <div className="grid gap-3">
            {upcoming.map((a) => (
              <AppointmentCard key={a.id} appointment={a} />
            ))}
          </div>
        )}
      </section>
      {history.length > 0 && (
        <section aria-labelledby="historial-title">
          <h2 id="historial-title" className="mb-3 text-xs font-medium tracking-[0.2em] text-subtle uppercase">
            Historial
          </h2>
          <div className="grid gap-3">
            {history.map((a) => (
              <AppointmentCard key={a.id} appointment={a} muted />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
