import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { getActiveBarbers } from "@/features/catalog/queries";
import { BarberCard } from "@/features/marketing/components/barber-card";
import { BookingCta } from "@/features/marketing/components/booking-cta";

export const metadata: Metadata = {
  title: "Barberos",
  description: "Conoce al equipo y reserva con tu barbero de confianza.",
};

export default async function BarbersPage() {
  const barbers = await getActiveBarbers();

  return (
    <>
      <Container className="pt-16 pb-8 lg:pt-24">
        <SectionHeading
          as="h1"
          eyebrow="Equipo"
          title="Barberos"
          description="Cada barbero tiene su estilo. Elige al tuyo al reservar."
        />
        <PlaceholderNotice className="mt-6">Perfiles de ejemplo, pendientes de recibir del cliente</PlaceholderNotice>
      </Container>

      <Container className="pb-8">
        {barbers.length === 0 ? (
          <p className="rounded-(--radius-card) border border-line/60 bg-surface p-8 text-muted">
            Pronto presentaremos a nuestro equipo.
          </p>
        ) : (
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {barbers.map((barber) => (
              <BarberCard key={barber.id} barber={barber} />
            ))}
          </div>
        )}
      </Container>

      <BookingCta />
    </>
  );
}
