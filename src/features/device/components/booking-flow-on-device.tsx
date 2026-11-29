"use client";

import { BookingFlow } from "@/features/booking/components/booking-flow";
import type { BookingPageData } from "@/features/booking/server/booking-page-data";
import { NOT_LOADED, saveDeviceAppointment, useDeviceProfile } from "../storage";

/**
 * The existing booking flow, unchanged, plus two device-only conveniences:
 * the saved profile prefills "Tus datos", and a confirmed booking is kept on
 * this device for "Mis citas". The flow, its API calls and validations are
 * exactly the same.
 */
export function BookingFlowOnDevice({ data, initialServiceSlug }: { data: BookingPageData; initialServiceSlug?: string }) {
  const profile = useDeviceProfile();
  return (
    <BookingFlow
      data={data}
      initialServiceSlug={initialServiceSlug}
      initialCustomer={profile === NOT_LOADED ? null : profile}
      onConfirmed={(result) => saveDeviceAppointment(result.appointment)}
    />
  );
}
