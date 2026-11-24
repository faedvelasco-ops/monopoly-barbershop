import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";

export function BookingCta() {
  return (
    <section aria-labelledby="cta-reserva" className="py-20 lg:py-28">
      <Container>
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-accent/30 bg-surface px-6 py-14 text-center sm:px-12 lg:py-20">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,rgb(212_176_122/0.16),transparent_70%)]"
          />
          <h2 id="cta-reserva" className="mx-auto max-w-2xl font-display text-3xl tracking-tight text-balance sm:text-5xl">
            Tu próximo corte, a un par de toques.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted">
            Elige servicio, barbero y horario en línea, sin llamadas ni esperas.
          </p>
          <ButtonLink href="/reservar" size="lg" className="mt-8">
            Reservar cita
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
