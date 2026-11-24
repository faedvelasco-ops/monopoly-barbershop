import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { BookingFlow } from "@/features/booking/components/booking-flow";
import { getBookingPageData } from "@/features/booking/server/booking-page-data";

export const metadata: Metadata = {
  title: "Reservar cita",
  description: "Elige servicio, barbero, día y hora. Reserva tu cita en línea.",
};

export default function BookingPage({ searchParams }: PageProps<"/reservar">) {
  return (
    <Container className="max-w-3xl pt-12 lg:pt-20">
      <SectionHeading as="h1" eyebrow="Reserva en línea" title="Reservar cita" className="mb-10" />
      <Suspense fallback={<BookingSkeleton />}>
        <BookingLoader searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function BookingLoader({ searchParams }: Pick<PageProps<"/reservar">, "searchParams">) {
  const [data, params] = await Promise.all([getBookingPageData(), searchParams]);
  const servicio = typeof params.servicio === "string" ? params.servicio : undefined;
  return <BookingFlow data={data} initialServiceSlug={servicio} />;
}

function BookingSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-3">
      <div className="mb-6 h-1 w-full animate-pulse rounded-full bg-surface" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
      ))}
    </div>
  );
}
