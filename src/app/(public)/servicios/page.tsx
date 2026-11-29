import type { Metadata } from "next";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { getActiveServices } from "@/features/catalog/queries";
import { ServiceCard } from "@/features/marketing/components/service-card";

export const metadata: Metadata = {
  title: "Servicios",
  description: "Servicios de barbería con precio y duración. Reserva en línea.",
};

export default async function ServicesPage() {
  const services = await getActiveServices();

  return (
    <PageShell wide>
      <PageHeader title="Servicios" subtitle="Precio final y duración aproximada de cada servicio.">
        <PlaceholderNotice className="mt-4">Precios y duraciones de ejemplo, pendientes de confirmar</PlaceholderNotice>
      </PageHeader>

      {services.length === 0 ? (
        <p role="status" className="rounded-(--radius-card) border border-line/60 bg-surface p-8 text-muted">
          Estamos actualizando nuestro catálogo. Vuelve pronto o contáctanos.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
