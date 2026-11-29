import Image from "next/image";
import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { PageShell } from "@/components/app/page-shell";
import { ChevronRightIcon, MapPinIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { siteConfig } from "@/config/site";
import { getActiveBarbers, getBusinessHours, getFeaturedServices } from "@/features/catalog/queries";
import { Greeting, NextAppointment } from "@/features/device/components/device-sections";
import { HoursList } from "@/features/marketing/components/hours-list";
import { ServiceCard } from "@/features/marketing/components/service-card";

export default async function HomePage() {
  const [services, barbers, hours] = await Promise.all([getFeaturedServices(), getActiveBarbers(), getBusinessHours()]);

  // grid-cols-[minmax(0,1fr)]: the horizontal rails must scroll, not widen the column (cf. T-021).
  return (
    <PageShell className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <header>
        <Greeting />
      </header>

      {/* Hero card with the main action */}
      <section
        aria-label="Reserva rápida"
        className="grid overflow-hidden rounded-[1.75rem] border border-line/60 bg-black sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center"
      >
        {/* The logo artwork sits on black, so the card uses black to blend its edges. */}
        <Image
          src={siteConfig.logo.src}
          width={siteConfig.logo.width}
          height={siteConfig.logo.height}
          alt={`Logo de ${siteConfig.name}`}
          priority
          sizes="(min-width: 640px) 18rem, 100vw"
          className="mx-auto aspect-square w-full max-w-72 object-contain"
        />
        <div className="p-5 pt-1 sm:p-8">
          <p className="font-display text-2xl leading-tight tracking-tight text-balance">{siteConfig.tagline}</p>
          <Link
            href="/reservar"
            className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-on-accent transition-transform active:scale-[0.98]"
          >
            <PlusIcon width={18} height={18} strokeWidth={2.25} />
            Reservar cita
          </Link>
        </div>
      </section>

      <NextAppointment />

      {/* Featured services rail */}
      <section aria-labelledby="servicios-title">
        <RailHeader id="servicios-title" title="Lo más pedido" href="/servicios" linkLabel="Ver todos los servicios" />
        <div className="rail -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} className="w-[17rem] shrink-0 snap-start sm:p-6" />
          ))}
        </div>
      </section>

      {/* Quick access */}
      <section aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3">
        <QuickLink href="/barberos" icon={UsersIcon} title="Barberos" subtitle={`${barbers.length} en el equipo`} />
        <QuickLink href="/contacto" icon={MapPinIcon} title="Contacto" subtitle="Ubicación, horario y redes" />
      </section>

      {/* Team rail */}
      <section aria-labelledby="equipo-title">
        <RailHeader id="equipo-title" title="Manos expertas" href="/barberos" linkLabel="Conocer al equipo" />
        {/* Focusable so keyboard users can scroll it: its cards have no links (axe scrollable-region-focusable). */}
        <ul
          tabIndex={0}
          aria-label="Equipo (desliza para ver más)"
          className="rail -mx-4 flex snap-x gap-3 overflow-x-auto rounded-(--radius-card) px-4 pb-1 sm:-mx-6 sm:px-6"
        >
          {barbers.map((barber) => {
            const headingId = `inicio-barbero-${barber.slug}`;
            const initials = barber.name
              .split(/\s+/)
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <li key={barber.id} className="shrink-0 snap-start">
                <article aria-labelledby={headingId} className="flex w-36 flex-col items-center rounded-(--radius-card) border border-line/60 bg-surface p-4 text-center">
                  <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-surface-raised font-display text-xl text-accent">
                    {initials}
                  </span>
                  <h3 id={headingId} className="mt-3 font-medium">
                    {barber.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">{barber.role}</p>
                </article>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Hours and location */}
      <section aria-labelledby="visita-title" className="rounded-(--radius-card) border border-line/60 bg-surface p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id="visita-title" className="font-display text-xl tracking-tight">
            Horario y ubicación
          </h2>
          <Link href="/contacto" className="flex shrink-0 items-center gap-1 text-sm text-accent">
            Ver contacto <ChevronRightIcon width={16} height={16} />
          </Link>
        </div>
        <address className="mt-2 text-sm text-muted not-italic">{siteConfig.contact.addressLines.join(", ")}</address>
        <HoursList windows={hours} className="mt-3 text-sm" />
      </section>

      <PlaceholderNotice className="justify-self-start">Servicios, equipo y horario de ejemplo</PlaceholderNotice>
    </PageShell>
  );
}

function RailHeader({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 id={id} className="font-display text-xl tracking-tight">
        {title}
      </h2>
      <Link href={href} className="flex items-center gap-1 text-sm text-accent">
        {linkLabel} <ChevronRightIcon width={16} height={16} />
      </Link>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className={"flex flex-col gap-3 rounded-(--radius-card) border border-line/60 bg-surface p-4 transition-colors hover:border-accent/50 active:scale-[0.98]"}
    >
      <Icon width={22} height={22} className="text-accent" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-xs text-muted">{subtitle}</span>
      </span>
    </Link>
  );
}
