import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { BookingFlowOnDevice } from "@/features/device/components/booking-flow-on-device";
import { getBookingPageData } from "@/features/booking/server/booking-page-data";

export const metadata: Metadata = {
  title: "Reservar cita",
  description: "Elige servicio, barbero, día y hora. Reserva tu cita en línea.",
};

export default function BookingPage({ searchParams }: PageProps<"/reservar">) {
  return (
    <PageShell>
      <PageHeader title="Reservar cita" />
      <Suspense fallback={<BookingSkeleton />}>
        <BookingLoader searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function BookingLoader({ searchParams }: Pick<PageProps<"/reservar">, "searchParams">) {
  const [data, params] = await Promise.all([getBookingPageData(), searchParams]);
  const servicio = typeof params.servicio === "string" ? params.servicio : undefined;
  return <BookingFlowOnDevice data={data} initialServiceSlug={servicio} />;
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
