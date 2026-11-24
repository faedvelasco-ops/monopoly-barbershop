import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Reservar cita" };

export default function Page() {
  return <ComingSoon title="Reservar cita" description="El flujo de reservas en línea llega en el Sprint 2." />;
}
