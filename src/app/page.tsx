import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

// Sprint 0 shell. The full premium home (services, barbers, gallery) lands in Sprint 1.
export default function HomePage() {
  return (
    <section className="relative flex flex-1 items-center overflow-hidden py-24 lg:py-36">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_85%_0%,rgb(212_176_122/0.14),transparent_70%)]"
      />
      <Container className="relative">
        <p className="mb-6 text-xs font-medium tracking-[0.3em] text-accent uppercase">
          Barbería · Reservas en línea
        </p>
        <h1 className="max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl">
          {siteConfig.tagline}
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted text-pretty">{siteConfig.description}</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/reservar" size="lg">
            Reservar cita
          </ButtonLink>
          <ButtonLink href="/servicios" size="lg" variant="secondary">
            Ver servicios
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
