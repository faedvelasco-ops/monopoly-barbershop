import type { Metadata } from "next";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { getActiveBarbers } from "@/features/catalog/queries";
import { BarberCard } from "@/features/marketing/components/barber-card";

export const metadata: Metadata = {
  title: "Barberos",
  description: "Conoce al equipo y reserva con tu barbero de confianza.",
};

export default async function BarbersPage() {
  const barbers = await getActiveBarbers();

  return (
    <PageShell wide>
      <PageHeader title="Barberos" subtitle="Cada barbero tiene su estilo. Elige al tuyo al reservar.">
        <PlaceholderNotice className="mt-4">Perfiles de ejemplo, pendientes de recibir del cliente</PlaceholderNotice>
      </PageHeader>

      {barbers.length === 0 ? (
        <p role="status" className="rounded-(--radius-card) border border-line/60 bg-surface p-8 text-muted">
          Pronto presentaremos a nuestro equipo.
        </p>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {barbers.map((barber) => (
            <BarberCard key={barber.id} barber={barber} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
