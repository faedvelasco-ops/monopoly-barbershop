import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Contacto" };

export default function Page() {
  return <ComingSoon title="Contacto" description="Dirección, horarios y redes. Disponible en el Sprint 1." />;
}
