import { PlaceholderArt } from "@/components/ui/placeholder-art";
import type { Barber } from "@/features/catalog/types";

export function BarberCard({ barber }: { barber: Barber }) {
  const headingId = `barbero-${barber.slug}`;
  const initials = barber.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    // Mobile: compact row (portrait beside text) so three profiles don't fill three screens.
    <article aria-labelledby={headingId} className="grid grid-cols-[7.5rem_1fr] items-start gap-x-5 sm:flex sm:flex-col">
      <PlaceholderArt subject={`retrato de ${barber.name}`} monogram={initials} className="aspect-4/5 w-full" />
      <div className="sm:mt-5">
        <h3 id={headingId} className="font-display text-2xl tracking-tight">
          {barber.name}
        </h3>
        <p className="mt-1 text-sm tracking-wide text-accent">{barber.role}</p>
        <p className="mt-3 text-sm text-muted text-pretty sm:text-base">{barber.bio}</p>
        {barber.specialties.length > 0 && (
          <ul aria-label="Especialidades" className="mt-4 flex flex-wrap gap-2">
            {barber.specialties.map((specialty) => (
              <li key={specialty} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                {specialty}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
