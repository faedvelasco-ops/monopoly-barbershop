import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { PlaceholderArt } from "@/components/ui/placeholder-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { getActiveBarbers, getBusinessHours, getContactInfo, getFeaturedServices } from "@/features/catalog/queries";
import { BarberCard } from "@/features/marketing/components/barber-card";
import { BookingCta } from "@/features/marketing/components/booking-cta";
import { HoursList } from "@/features/marketing/components/hours-list";
import { ServiceCard } from "@/features/marketing/components/service-card";

const pillars = [
  { title: "Precisión", text: "Cada corte se adapta a tu tipo de cabello, tu rostro y tu estilo de vida." },
  { title: "Tiempo respetado", text: "Reserva en línea y llega a tu hora. Tu cita es tuya." },
  { title: "Ambiente cuidado", text: "Un espacio tranquilo, herramientas limpias y atención sin prisas." },
];

const gallery = [
  { subject: "corte terminado, vista lateral", className: "col-span-2 row-span-2" },
  { subject: "detalle de fade", className: "" },
  { subject: "arreglo de barba", className: "" },
  { subject: "interior de la barbería", className: "col-span-2 sm:col-span-1" },
  { subject: "herramientas de barbería", className: "hidden sm:flex" },
];

export default async function HomePage() {
  const [services, barbers, hours, contact] = await Promise.all([
    getFeaturedServices(),
    getActiveBarbers(),
    getBusinessHours(),
    getContactInfo(),
  ]);

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_85%_0%,rgb(212_176_122/0.14),transparent_70%)]"
        />
        <Container className="grid items-center gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
          <div>
            <p className="mb-6 text-xs font-medium tracking-[0.3em] text-accent uppercase">
              Barbería · Reservas en línea
            </p>
            <h1
              id="hero-title"
              className="font-display text-5xl leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl"
            >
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
          </div>
          <PlaceholderArt subject="barbero trabajando" monogram="B" className="aspect-4/3 max-h-[34rem] w-full lg:aspect-4/5" />
        </Container>
      </section>

      {/* Pillars */}
      <section aria-label="Lo que nos distingue" className="border-y border-line/60 bg-surface/40">
        <Container className="grid gap-10 py-14 sm:grid-cols-3 lg:py-16">
          {pillars.map((pillar, i) => (
            <div key={pillar.title}>
              <p aria-hidden="true" className="font-display text-sm text-accent">
                0{i + 1}
              </p>
              <h2 className="mt-2 font-display text-xl tracking-tight">{pillar.title}</h2>
              <p className="mt-2 text-sm text-muted text-pretty">{pillar.text}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* Featured services */}
      <section aria-labelledby="servicios-title" className="py-20 lg:py-28">
        <Container>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="servicios-title" eyebrow="Servicios" title="Lo más pedido" />
            <ButtonLink href="/servicios" variant="secondary" className="self-start sm:self-auto">
              Ver todos los servicios
            </ButtonLink>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3 md:gap-6">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </Container>
      </section>

      {/* Team */}
      <section aria-labelledby="equipo-title" className="py-20 lg:py-28">
        <Container>
          <SectionHeading
            id="equipo-title"
            eyebrow="Equipo"
            title="Manos expertas"
            description="Elige a tu barbero de confianza al reservar, o deja que te asignemos el primero disponible."
          />
          <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {barbers.map((barber) => (
              <BarberCard key={barber.id} barber={barber} />
            ))}
          </div>
        </Container>
      </section>

      {/* Gallery */}
      <section aria-labelledby="galeria-title" className="py-20 lg:py-28">
        <Container>
          <SectionHeading id="galeria-title" eyebrow="Galería" title="Nuestro trabajo" />
          <div className="mt-12 grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:grid-cols-4 sm:gap-4">
            {gallery.map((item) => (
              <PlaceholderArt key={item.subject} subject={item.subject} className={item.className} />
            ))}
          </div>
        </Container>
      </section>

      {/* Visit */}
      <section aria-labelledby="visita-title" className="py-20 lg:py-28">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading id="visita-title" eyebrow="Visítanos" title="Horario y ubicación" />
            <address className="mt-8 text-lg not-italic text-muted">
              {contact.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <ButtonLink href="/contacto" variant="secondary" className="mt-8">
              Ver contacto
            </ButtonLink>
          </div>
          <div className="rounded-(--radius-card) border border-line/60 bg-surface p-6 sm:p-8">
            <h3 className="font-display text-xl tracking-tight">Horario</h3>
            <HoursList windows={hours} className="mt-4" />
          </div>
        </Container>
      </section>

      <BookingCta />
    </>
  );
}
