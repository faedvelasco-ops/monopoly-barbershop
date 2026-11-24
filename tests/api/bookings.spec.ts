import { randomUUID } from "node:crypto";
import { zonedToInstant } from "@/features/availability/local-time";
import { bookingPayload, customer, randomSundayStart, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { ANY_BARBER_WINDOW, expect, test } from "../support/fixtures";
import { getSeedService } from "../support/seed";

async function activeAppointments(barberId: string, startsAt: Date) {
  return query<{ id: string }>(
    "select id from appointments where barber_id = $1 and starts_at = $2 and status in ('pending','confirmed')",
    [barberId, startsAt.toISOString()],
  );
}

test.describe("POST /api/bookings @booking", () => {
  test("TC-007 crea una cita válida y devuelve el resumen", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);

    const response = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }),
    });

    expect(response.status()).toBe(201);
    const { created, appointment } = await response.json();
    expect(created).toBe(true);
    expect(appointment).toMatchObject({
      status: "confirmed",
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + service.duration_minutes * 60_000).toISOString(),
      timeZone: settings.time_zone,
      barber: { id: barber.id, name: barber.name },
      service: { id: service.id, name: service.name, priceCents: service.price_cents },
    });
    expect(await activeAppointments(barber.id, startsAt)).toHaveLength(1);
  });

  test("TC-009 rechaza con 409 un horario ya ocupado", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);

    const first = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(first.status()).toBe(201);

    // Overlapping, not identical: starts 15 minutes into the first appointment.
    const overlapping = new Date(startsAt.getTime() + 15 * 60_000);
    const second = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: overlapping }),
    });

    expect(second.status()).toBe(409);
    expect((await second.json()).error.code).toBe("slot_unavailable");
  });

  test("TC-013 reenviar la misma solicitud no duplica la cita", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("barba");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const payload = bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt });

    const first = await request.post("/api/bookings", { data: payload });
    const retry = await request.post("/api/bookings", { data: payload });

    expect(first.status()).toBe(201);
    expect(retry.status()).toBe(200);
    expect((await retry.json()).appointment.id).toBe((await first.json()).appointment.id);
    expect(await activeAppointments(barber.id, startsAt)).toHaveLength(1);
  });

  test("TC-013 duplicados simultáneos (doble clic) producen una sola cita", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("barba");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const payload = bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt });

    const responses = await Promise.all(Array.from({ length: 5 }, () => request.post("/api/bookings", { data: payload })));
    const statuses = responses.map((r) => r.status()).sort();
    const ids = new Set(await Promise.all(responses.map(async (r) => (await r.json()).appointment.id)));

    expect(statuses).toEqual([200, 200, 200, 200, 201]);
    expect(ids.size).toBe(1);
    expect(await activeAppointments(barber.id, startsAt)).toHaveLength(1);
  });

  test("TC-014 solicitudes concurrentes al mismo horario: solo una se confirma", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const attempts = 10;

    // Different customers and idempotency keys: genuinely competing bookings.
    const responses = await Promise.all(
      Array.from({ length: attempts }, () =>
        request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) }),
      ),
    );
    const statuses = responses.map((r) => r.status());

    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(attempts - 1);
    for (const response of responses.filter((r) => r.status() === 409)) {
      expect((await response.json()).error.code).toBe("slot_unavailable");
    }
    expect(await activeAppointments(barber.id, startsAt)).toHaveLength(1);
  });

  test("con 'cualquier barbero' asigna a uno libre cuando el primero está ocupado", async ({ request, anyBarberWindow, settings }) => {
    // DC-14: inside the reserved window the only candidates are this test's two barbers.
    const busy = await anyBarberWindow.createBarber();
    const free = await anyBarberWindow.createBarber();
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const startsAt = zonedToInstant(sunday, ANY_BARBER_WINDOW.bookAt, settings.time_zone);

    const taken = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: busy.id, startsAt }) });
    expect(taken.status()).toBe(201);

    const anyBarber = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: "any", startsAt }) });
    expect(anyBarber.status()).toBe(201);
    // Deterministic now: the one free candidate, not merely "someone other than busy".
    expect((await anyBarber.json()).appointment.barber.id).toBe(free.id);
  });

  test("DC-14 los barberos normales de prueba no pueden ocupar la franja reservada a 'cualquier barbero'", async ({ createBarber }) => {
    await expect(createBarber({ opens: "21:00", closes: "23:00" })).rejects.toThrow(/reserved for "any barber"/);
    await expect(createBarber({ opens: "22:00", closes: "22:30" })).rejects.toThrow(/reserved for "any barber"/);
    await expect(createBarber({ opens: "08:00", closes: "22:00" })).resolves.toMatchObject({ id: expect.any(String) });
  });

  test("TC-008 rechaza un horario en el pasado", async ({ request, createBarber }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const yesterday = new Date(Date.now() - 24 * 3_600_000);

    const response = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: yesterday }),
    });

    expect(response.status()).toBe(422);
    expect((await response.json()).error.code).toBe("past_start");
  });

  test("rechaza un horario fuera del horario del barbero", async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "08:00", closes: "12:00" });
    const service = await getSeedService("corte-clasico");
    const { date } = randomSundayStart(settings.time_zone, settings.max_advance_days);

    const response = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(date, "15:00", settings.time_zone) }),
    });

    expect(response.status()).toBe(409);
  });

  test("rechaza un servicio inactivo", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const inactive = await getSeedService("servicio-inactivo");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);

    const response = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: inactive.id, barberId: barber.id, startsAt }),
    });

    expect(response.status()).toBe(422);
    expect((await response.json()).error.code).toBe("service_unavailable");
  });
});

test.describe("Validación de entrada @booking", () => {
  const validBase = async (settings: { time_zone: string; max_advance_days: number }) => ({
    serviceId: (await getSeedService("corte-clasico")).id,
    barberId: "any",
    startsAt: randomSundayStart(settings.time_zone, settings.max_advance_days).startsAt,
  });

  test("TC-012 datos incompletos devuelven 422 con el campo que falla", async ({ request, settings }) => {
    const payload = bookingPayload({ ...(await validBase(settings)), customer: customer({ name: "" }) });

    const response = await request.post("/api/bookings", { data: payload });

    expect(response.status()).toBe(422);
    const { error } = await response.json();
    expect(error.code).toBe("invalid_request");
    expect(Object.keys(error.fields)).toEqual(["customer.name"]);
  });

  test("teléfono inválido devuelve 422 en customer.phone", async ({ request, settings }) => {
    const payload = bookingPayload({ ...(await validBase(settings)), customer: customer({ phone: "12" }) });

    const response = await request.post("/api/bookings", { data: payload });

    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toHaveProperty(["customer.phone"]);
  });

  test("el honeypot relleno se rechaza", async ({ request, settings }) => {
    const payload = bookingPayload({ ...(await validBase(settings)), website: "http://spam.example" });

    const response = await request.post("/api/bookings", { data: payload });

    expect(response.status()).toBe(422);
    expect((await response.json()).error.fields).toHaveProperty("website");
  });

  test("JSON mal formado devuelve 400", async ({ request }) => {
    const response = await request.post("/api/bookings", {
      data: Buffer.from("{not json"), // a plain string would be JSON-encoded by Playwright
      headers: { "content-type": "application/json" },
    });
    expect(response.status()).toBe(400);
  });

  test("no se crea nada cuando la validación falla", async ({ request, settings }) => {
    const key = randomUUID();
    await request.post("/api/bookings", {
      data: bookingPayload({ ...(await validBase(settings)), customer: customer({ name: "" }), idempotencyKey: key }),
    });
    expect(await query("select 1 from appointments where idempotency_key = $1", [key])).toHaveLength(0);
  });
});
