import { randomUUID } from "node:crypto";
import { randomSundayStart } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { getSeedService } from "../support/seed";

/**
 * What a visitor can do with the public (publishable) key straight against
 * Supabase, bypassing our API. SEC-002, SEC-003, SEC-005.
 */
const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicHeaders = () => {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
};

test.describe("RLS con la clave pública @security", () => {
  test("SEC-005 no puede leer citas ni clientes", async ({ request }) => {
    for (const table of ["appointments", "customers", "appointment_events"]) {
      const response = await request.get(`${supabaseUrl()}/rest/v1/${table}?select=*&limit=1`, { headers: publicHeaders() });
      // Either denied outright or an empty result — never data.
      if (response.ok()) expect(await response.json(), table).toEqual([]);
      else expect([401, 403], table).toContain(response.status());
    }
  });

  test("SEC-003 solo ve servicios y barberos activos", async ({ request }) => {
    const services = await (await request.get(`${supabaseUrl()}/rest/v1/services?select=slug,active`, { headers: publicHeaders() })).json();
    const barbers = await (await request.get(`${supabaseUrl()}/rest/v1/barbers?select=slug,active`, { headers: publicHeaders() })).json();

    expect(services.length).toBeGreaterThan(0);
    expect(services.every((s: { active: boolean }) => s.active)).toBe(true);
    expect(barbers.every((b: { active: boolean }) => b.active)).toBe(true);
  });

  test("SEC-002 no puede crear citas llamando a la función directamente", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const key = randomUUID();

    const response = await request.post(`${supabaseUrl()}/rest/v1/rpc/create_booking`, {
      headers: publicHeaders(),
      data: {
        p_service_id: service.id,
        p_barber_ids: [barber.id],
        p_starts_at: randomSundayStart(settings.time_zone, settings.max_advance_days).startsAt.toISOString(),
        p_customer_name: "Atacante",
        p_customer_phone: "+525599999999",
        p_customer_email: "",
        p_idempotency_key: key,
      },
    });

    expect(response.ok()).toBe(false);
    expect(await query("select 1 from appointments where idempotency_key = $1", [key])).toHaveLength(0);
  });

  test("no puede insertar en appointments ni modificar el catálogo", async ({ request }) => {
    const insert = await request.post(`${supabaseUrl()}/rest/v1/appointments`, { headers: publicHeaders(), data: {} });
    expect(insert.ok()).toBe(false);

    const update = await request.patch(`${supabaseUrl()}/rest/v1/services?slug=eq.corte-clasico`, {
      headers: { ...publicHeaders(), Prefer: "return=representation" },
      data: { price_cents: 1 },
    });
    // RLS without an update policy matches zero rows.
    if (update.ok()) expect(await update.json()).toEqual([]);
    const [row] = await query<{ price_cents: number }>("select price_cents from services where slug = 'corte-clasico'");
    expect(row.price_cents).not.toBe(1);
  });
});

test.describe("Integridad en base de datos @security", () => {
  test("la restricción de exclusión impide solapes aunque se salte la aplicación", async ({ createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const [customer] = await query<{ id: string }>(
      "insert into customers (full_name, phone) values ('Prueba DB', $1) returning id",
      [`+52558${String(Date.now()).slice(-7)}`],
    );
    const insert = (start: Date, minutes: number) =>
      query(
        `insert into appointments (barber_id, service_id, customer_id, customer_name, starts_at, ends_at, blocked_until, status, service_name, price_cents, idempotency_key)
         values ($1, $2, $3, 'Prueba DB', $4, $5, $5, 'confirmed', 'x', 0, gen_random_uuid())`,
        [barber.id, service.id, customer.id, start.toISOString(), new Date(start.getTime() + minutes * 60_000).toISOString()],
      );

    await insert(startsAt, 45);
    await expect(insert(new Date(startsAt.getTime() + 30 * 60_000), 45)).rejects.toMatchObject({ code: "23P01" });
    // Back-to-back is allowed (half-open ranges).
    await expect(insert(new Date(startsAt.getTime() + 45 * 60_000), 45)).resolves.toBeDefined();
  });

  test("una cita cancelada libera el horario (TC-018, nivel DB)", async ({ request, createBarber, settings }) => {
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const book = () =>
      request.post("/api/bookings", {
        data: {
          serviceId: service.id,
          barberId: barber.id,
          startsAt: startsAt.toISOString(),
          customer: { name: "Cliente Prueba", phone: `+52557${String(Math.random()).slice(2, 9)}` },
          idempotencyKey: randomUUID(),
        },
      });

    const first = await book();
    expect(first.status()).toBe(201);
    await query("update appointments set status = 'cancelled' where id = $1", [(await first.json()).appointment.id]);

    expect((await book()).status()).toBe(201);
  });
});
