import Link from "next/link";
import { siteConfig } from "@/config/site";
import { formatDuration, formatPrice } from "@/features/catalog/format";
import type { Service } from "@/features/catalog/types";
import { cn } from "@/lib/cn";

type ServiceCardProps = { service: Service; className?: string };

export function ServiceCard({ service, className }: ServiceCardProps) {
  const headingId = `servicio-${service.slug}`;
  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "group relative flex flex-col rounded-(--radius-card) border border-line/60 bg-surface p-6 transition-colors duration-500 ease-premium hover:border-accent/50 sm:p-8",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 id={headingId} className="font-display text-2xl tracking-tight">
          {service.name}
        </h3>
        <ServiceFacts service={service} className="shrink-0 text-right" />
      </div>
      <p className="mt-3 flex-1 text-muted text-pretty">{service.description}</p>
      <Link
        href={`/reservar?servicio=${service.slug}`}
        className="mt-6 inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-accent transition-colors hover:text-accent-strong"
      >
        Reservar<span className="sr-only"> {service.name}</span>
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </Link>
    </article>
  );
}

export function ServiceFacts({ service, className }: ServiceCardProps) {
  return (
    <dl className={cn("text-sm", className)}>
      <dt className="sr-only">Precio</dt>
      <dd className="font-display text-xl text-fg">
        {formatPrice(service.priceCents, siteConfig.currency, siteConfig.numberLocale)}
      </dd>
      <dt className="sr-only">Duración</dt>
      <dd className="text-subtle">{formatDuration(service.durationMinutes)}</dd>
    </dl>
  );
}
