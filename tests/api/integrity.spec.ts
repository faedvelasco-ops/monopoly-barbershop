import { zonedToInstant } from "@/features/availability/local-time";
import { activeAppointmentsAt } from "../support/appointments";
import { bookingPayload, customer, uniquePhone, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { getSeedService } from "../support/seed";
import { ADMIN_USER, signInForToken } from "../support/users";

/**
 * Regression tests for the Sprint 0–3 audit findings DC-01 and DC-02
 * (reproductions E1 and E2 of that audit).
 */
const rest = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`;
const headersFor = (token: string) => ({
  apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

test.describe("DC-01 · integridad de clientes @booking @security", () => {
  test("E1: una reserva anónima con el mismo teléfono no altera los datos del cliente existente", async ({
    request,
    createBarber,
    settings,
  }) => {
    const barber = await createBarber({ opens: "09:00", closes: "18:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const phone = uniquePhone();
    const maria = customer({ name: "María Original", phone, email: "maria@ejemplo.test" });
    const attacker = customer({ name: "Atacante Anónimo", phone, email: "atacante@ejemplo.test" });

    const first = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(sunday, "10:00", settings.time_zone), customer: maria }),
    });
    expect(first.status()).toBe(201);
    const second = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(sunday, "13:00", settings.time_zone), customer: attacker }),
    });
    expect(second.status()).toBe(201);

    // The registered customer keeps the data it was created with.
    const [stored] = await query<{ full_name: string; email: string | null }>(
      "select full_name, email from customers where phone = $1",
      [phone],
    );
    expect(stored).toEqual({ full_name: "María Original", email: "maria@ejemplo.test" });

    // Both appointments stay linked to the same phone identity (history is not split).
    const ids = [(await first.json()).appointment.id, (await second.json()).appointment.id];
    const links = await query<{ customer_id: string }>("select customer_id from appointments where id = any($1)", [ids]);
    expect(new Set(links.map((l) => l.customer_id)).size).toBe(1);
  });
});

test.describe("DC-02 · completar citas futuras @booking @admin @security", () => {
  test("E2: completar una cita futura se rechaza y el horario sigue ocupado", async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const startsAt = zonedToInstant(sunday, "10:00", settings.time_zone);

    const booked = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(booked.status()).toBe(201);
    const appointmentId = (await booked.json()).appointment.id;

    const token = await signInForToken(ADMIN_USER);
    const complete = await request.post(rest("rpc/admin_set_appointment_status"), {
      headers: headersFor(token),
      data: { p_appointment_id: appointmentId, p_status: "completed" },
    });
    expect(complete.ok()).toBe(false);
    expect((await complete.json()).message).toBe("too_early");
    const [row] = await query<{ status: string }>("select status from appointments where id = $1", [appointmentId]);
    expect(row.status).toBe("confirmed");

    const rival = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(rival.status()).toBe(409);
    expect(await activeAppointmentsAt(barber.id, startsAt)).toHaveLength(1);
  });

  test("una cita completada sigue ocupando su horario (disponibilidad y restricción)", async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const service = await getSeedService("corte-clasico"); // 45 min
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const startsAt = zonedToInstant(sunday, "10:00", settings.time_zone);

    const booked = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(booked.status()).toBe(201);
    // However it got there (manual SQL, legacy data…), a completed appointment occupied its time.
    await query("update appointments set status = 'completed' where id = $1", [(await booked.json()).appointment.id]);

    const availability = await request.get("/api/availability", { params: { service: service.id, barber: barber.id, date: sunday } });
    const times = ((await availability.json()) as { slots: { time: string }[] }).slots.map((s) => s.time);
    expect(times).not.toContain("10:00");
    expect(times).not.toContain("10:30"); // overlaps 10:00–10:45

    const rival = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(rival.status()).toBe(409);
    expect(await activeAppointmentsAt(barber.id, startsAt)).toHaveLength(1);
  });
});
