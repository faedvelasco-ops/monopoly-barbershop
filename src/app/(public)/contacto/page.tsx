import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PlaceholderArt } from "@/components/ui/placeholder-art";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { getBusinessHours } from "@/features/catalog/queries";
import { BookingCta } from "@/features/marketing/components/booking-cta";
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
    <>
      <Container className="pt-16 pb-8 lg:pt-24">
        <SectionHeading as="h1" eyebrow="Contacto" title="Contacto" description="Estamos para atenderte." />
        <PlaceholderNotice className="mt-6">Datos de contacto de ejemplo, pendientes de confirmar</PlaceholderNotice>
      </Container>

      <Container className="grid gap-10 pb-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-10">
          <ContactDetails contact={contact} />
          <section aria-labelledby="horario-title" className="rounded-(--radius-card) border border-line/60 bg-surface p-6 sm:p-8">
            <h2 id="horario-title" className="font-display text-xl tracking-tight">
              Horario
            </h2>
            <HoursList windows={hours} className="mt-4" />
          </section>
        </div>
        <PlaceholderArt subject="fachada de la barbería" monogram="B" className="aspect-square lg:aspect-auto" />
      </Container>

      <BookingCta />
    </>
  );
}
