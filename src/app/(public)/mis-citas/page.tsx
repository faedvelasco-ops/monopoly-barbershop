import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { MyAppointments } from "@/features/device/components/device-sections";

export const metadata: Metadata = {
  title: "Mis citas",
  description: "Tus próximas citas e historial.",
};

export default function MyAppointmentsPage() {
  return (
    <PageShell>
      <PageHeader title="Mis citas" subtitle="Reservas hechas desde este dispositivo." />
      <MyAppointments />
      <p className="mt-8 text-sm text-muted">
        ¿Necesitas cambiar o cancelar una cita?{" "}
        <Link href="/contacto" className="text-accent underline underline-offset-4">
          Contacta a la barbería
        </Link>
        . El estado mostrado es el del momento de la reserva.
      </p>
    </PageShell>
  );
}
