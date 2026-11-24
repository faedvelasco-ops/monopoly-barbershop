import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Servicios" };

export default function Page() {
  return <ComingSoon title="Servicios" description="Catálogo de servicios con precio y duración. Disponible en el Sprint 1." />;
}
