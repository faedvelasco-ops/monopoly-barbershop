import type { Metadata } from "next";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { PlaceholderArt } from "@/components/ui/placeholder-art";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { siteConfig } from "@/config/site";
import { getBusinessHours } from "@/features/catalog/queries";
import { ContactDetails } from "@/features/marketing/components/contact-details";
import { HoursList } from "@/features/marketing/components/hours-list";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Dirección, horario, teléfono y redes de la barbería.",
};

export default async function ContactPage() {
  const hours = await getBusinessHours();
  const { contact } = siteConfig;

  return (
    <PageShell wide>
      <PageHeader title="Contacto" subtitle="Estamos para atenderte.">
        <PlaceholderNotice className="mt-4">Horario y foto de la fachada de ejemplo, pendientes de actualizar</PlaceholderNotice>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="grid gap-6">
          <div className="rounded-(--radius-card) border border-line/60 bg-surface p-5 sm:p-6">
            <ContactDetails contact={contact} />
          </div>
          <section aria-labelledby="horario-title" className="rounded-(--radius-card) border border-line/60 bg-surface p-5 sm:p-6">
            <h2 id="horario-title" className="font-display text-xl tracking-tight">
              Horario
            </h2>
            <HoursList windows={hours} className="mt-3" />
          </section>
        </div>
        <PlaceholderArt subject="fachada de la barbería" monogram="B" className="aspect-[4/3] lg:aspect-auto" />
      </div>
    </PageShell>
  );
}
