import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Barberos" };

export default function Page() {
  return <ComingSoon title="Barberos" description="Perfiles del equipo. Disponible cuando el cliente entregue la información." />;
}
