import { zonedToInstant } from "@/features/availability/local-time";
import { moveToStartedNow } from "../support/appointments";
import { bookingPayload, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { getSeedService } from "../support/seed";
import { ADMIN_USER, STAFF_USER, signInForToken } from "../support/users";

/**
 * Admin authorization straight against Supabase, bypassing the UI and the
 * Next.js server: the guarantee must come from RLS and the DB functions.
 */
const rest = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`;
const headersFor = (token?: string) => {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  return { apikey: key, Authorization: `Bearer ${token ?? key}`, "Content-Type": "application/json" };
};

test("nadie puede registrarse por su cuenta: las cuentas las crea el servidor", async ({ request }) => {
  const response = await request.post(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/signup`, {
    headers: headersFor(),
    data: { email: `intruso-${Date.now()}@barberia.test`, password: "intruso-password-123" },
  });
  expect(response.ok()).toBe(false);
  expect((await response.json()).error_code).toBe("signup_disabled");
});

test.describe("Autorización del panel @security @admin", () => {
  let appointmentId: string;

  test.beforeEach(async ({ request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const response = await request.post("/api/bookings", {
      data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(sunday, "09:00", settings.time_zone) }),
    });
    expect(response.status()).toBe(201);
    appointmentId = (await response.json()).appointment.id;
  });

  test("ADM-002 un usuario autenticado sin rol admin no ve citas ni clientes", async ({ request }) => {
    const token = await signInForToken(STAFF_USER);
    for (const table of ["appointments", "customers", "appointment_events"]) {
      const response = await request.get(rest(`${table}?select=*`), { headers: headersFor(token) });
      expect(response.ok(), table).toBe(true);
      expect(await response.json(), table).toEqual([]);
    }
  });

  test("SEC-002 un usuario sin rol admin no puede cambiar el estado de una cita", async ({ request }) => {
    const token = await signInForToken(STAFF_USER);
    const response = await request.post(rest("rpc/admin_set_appointment_status"), {
      headers: headersFor(token),
      data: { p_appointment_id: appointmentId, p_status: "cancelled" },
    });

    expect(response.ok()).toBe(false);
    expect((await response.json()).message).toBe("forbidden");
    const [row] = await query<{ status: string }>("select status from appointments where id = $1", [appointmentId]);
    expect(row.status).toBe("confirmed");
  });

  test("un visitante anónimo no puede llamar a la función de administración", async ({ request }) => {
    const response = await request.post(rest("rpc/admin_set_appointment_status"), {
      headers: headersFor(),
      data: { p_appointment_id: appointmentId, p_status: "cancelled" },
    });
    expect(response.ok()).toBe(false);
    const [row] = await query<{ status: string }>("select status from appointments where id = $1", [appointmentId]);
    expect(row.status).toBe("confirmed");
  });

  test("un admin ve la cita y el cambio queda auditado con su id", async ({ request }) => {
    // Only an appointment that has already started may be completed (DC-02).
    await moveToStartedNow(appointmentId);
    const token = await signInForToken(ADMIN_USER);
    const read = await request.get(rest(`appointments?id=eq.${appointmentId}&select=id,status`), { headers: headersFor(token) });
    expect(await read.json()).toEqual([{ id: appointmentId, status: "confirmed" }]);

    const change = await request.post(rest("rpc/admin_set_appointment_status"), {
      headers: headersFor(token),
      data: { p_appointment_id: appointmentId, p_status: "completed" },
    });
    expect(change.ok()).toBe(true);

    const [event] = await query<{ actor_id: string; new_values: { from: string; to: string } }>(
      "select e.actor_id, e.new_values from appointment_events e where appointment_id = $1 and event_type = 'status_changed'",
      [appointmentId],
    );
    const [admin] = await query<{ id: string }>("select id from auth.users where email = $1", [ADMIN_USER.email]);
    expect(event).toEqual({ actor_id: admin.id, new_values: { from: "confirmed", to: "completed" } });
  });

  test("las transiciones no permitidas se rechazan en la base de datos", async ({ request }) => {
    const token = await signInForToken(ADMIN_USER);
    const set = (status: string) =>
      request.post(rest("rpc/admin_set_appointment_status"), {
        headers: headersFor(token),
        data: { p_appointment_id: appointmentId, p_status: status },
      });

    expect((await set("cancelled")).ok()).toBe(true);
    // A cancelled appointment never reopens: its slot may already be rebooked.
    for (const status of ["confirmed", "completed", "pending"]) {
      const response = await set(status);
      expect(response.ok(), status).toBe(false);
      expect((await response.json()).message, status).toBe("invalid_transition");
    }
  });
});
