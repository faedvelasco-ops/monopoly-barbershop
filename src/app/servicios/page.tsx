import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { getActiveServices } from "@/features/catalog/queries";
import { BookingCta } from "@/features/marketing/components/booking-cta";
import { ServiceCard } from "@/features/marketing/components/service-card";

export const metadata: Metadata = {
  title: "Servicios",
  description: "Servicios de barbería con precio y duración. Reserva en línea.",
};

export default async function ServicesPage() {
  const services = await getActiveServices();

  return (
    <>
      <Container className="pt-16 pb-8 lg:pt-24">
        <SectionHeading
          as="h1"
          eyebrow="Servicios"
          title="Servicios"
          description="Precios finales y duración aproximada de cada servicio. Elige el tuyo y reserva en minutos."
        />
        <PlaceholderNotice className="mt-6">Precios y duraciones de ejemplo, pendientes de confirmar</PlaceholderNotice>
      </Container>

      <Container className="pb-8">
        {services.length === 0 ? (
          <p className="rounded-(--radius-card) border border-line/60 bg-surface p-8 text-muted">
            Estamos actualizando nuestro catálogo. Vuelve pronto o contáctanos.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </Container>

      <BookingCta />
    </>
  );
}
