import { addDays, localDateOf, zonedToInstant } from "@/features/availability/local-time";
import { bookingPayload, upcomingSundays } from "../support/builders";
import { expect, test } from "../support/fixtures";
import { getSeedBarbers, getSeedService } from "../support/seed";

type AvailabilityResponse = { date: string; timeZone: string; slots: { start: string; end: string; time: string }[] };

test.describe("GET /api/availability @booking", () => {
  test("TC-010 devuelve solo horarios dentro del horario del barbero", async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "11:00" });
    const service = await getSeedService("corte-clasico"); // 45 min
    const [date] = upcomingSundays(settings.time_zone, settings.max_advance_days);

    const response = await request.get("/api/availability", { params: { service: service.id, barber: barber.id, date } });

    expect(response.status()).toBe(200);
    const body = (await response.json()) as AvailabilityResponse;
    expect(body.timeZone).toBe(settings.time_zone);
    // 15-min steps from 09:00 while 45 min still fit before 11:00.
    expect(body.slots.map((s) => s.time)).toEqual(["09:00", "09:15", "09:30", "09:45", "10:00", "10:15"]);
    expect(response.headers()["cache-control"]).toContain("no-store");
  });

  test("TC-010 un horario reservado desaparece de la disponibilidad", async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "11:00" });
    const service = await getSeedService("corte-clasico");
    const [date] = upcomingSundays(settings.time_zone, settings.max_advance_days);

    const booked = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(date, "09:30", settings.time_zone) }),
    });
    expect(booked.status()).toBe(201);

    const response = await request.get("/api/availability", { params: { service: service.id, barber: barber.id, date } });
    const times = ((await response.json()) as AvailabilityResponse).slots.map((s) => s.time);

    // 09:30–10:15 is taken: anything overlapping it is gone (buffer = 0 in seed settings).
    expect(times).toEqual(["10:15"]);
  });

  test("un día sin horario no ofrece horarios", async ({ request, createBarber, settings }) => {
    const barber = await createBarber(); // works Sundays only
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const monday = addDays(sunday, 1);

    const response = await request.get("/api/availability", { params: { service: service.id, barber: barber.id, date: monday } });

    expect(response.status()).toBe(200);
    expect(((await response.json()) as AvailabilityResponse).slots).toEqual([]);
  });

  test("un barbero sin horario propio usa el del negocio (todos los días 08:00–22:00)", async ({ request, settings }) => {
    const service = await getSeedService("corte-clasico"); // 45 min
    const [seedBarber] = (await getSeedBarbers()).filter((b) => b.active);
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);

    const response = await request.get("/api/availability", { params: { service: service.id, barber: seedBarber.id, date: sunday } });
    const times = ((await response.json()) as AvailabilityResponse).slots.map((s) => s.time);

    // Not exact: someone may hold a real booking with a seed barber. Every slot must
    // fit in the business hours (last 45-min start is 21:15), and some must exist.
    expect(times.length).toBeGreaterThan(0);
    expect(times.every((t) => t >= "08:00" && t <= "21:15")).toBe(true);
  });

  test("TC-008 una fecha pasada no ofrece horarios", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const lastWeek = addDays(localDateOf(new Date(), settings.time_zone), -7);

    const response = await request.get("/api/availability", { params: { service: service.id, barber: barber.id, date: lastWeek } });

    expect(response.status()).toBe(200);
    expect(((await response.json()) as AvailabilityResponse).slots).toEqual([]);
  });

  test("parámetros inválidos devuelven 422", async ({ request }) => {
    for (const params of [
      { service: "no-es-uuid", date: "2030-01-01" },
      { service: "00000000-0000-4000-8000-000000000000", date: "mañana" },
      { service: "00000000-0000-4000-8000-000000000000", date: "2030-02-30" },
    ]) {
      const response = await request.get("/api/availability", { params });
      expect(response.status(), JSON.stringify(params)).toBe(422);
    }
  });

  test("un servicio inexistente devuelve 422", async ({ request, settings }) => {
    const [date] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const response = await request.get("/api/availability", {
      params: { service: "00000000-0000-4000-8000-000000000000", date },
    });
    expect(response.status()).toBe(422);
    expect((await response.json()).error.code).toBe("service_unavailable");
  });
});
