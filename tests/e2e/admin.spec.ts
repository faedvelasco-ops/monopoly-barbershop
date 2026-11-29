import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import type { APIRequestContext, Page } from "@playwright/test";
import { localDateOf, zonedToInstant } from "@/features/availability/local-time";
import { formatTime } from "@/features/booking/format";
import { moveToStartedNow } from "../support/appointments";
import { bookingPayload, customer, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { expect, test, type TestFixtures } from "../support/fixtures";
import { expectNoHorizontalOverflow, waitForAnimations } from "../support/layout";
import { getSeedService } from "../support/seed";
import { ADMIN_STORAGE_STATE, ADMIN_USER, STAFF_USER, TEST_PASSWORD, ensureUser } from "../support/users";

async function login(page: Page, user: { email: string; password: string }) {
  await page.getByLabel("Correo").fill(user.email);
  await page.getByLabel("Contraseña").fill(user.password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

const loginError = (page: Page) => page.getByRole("main").getByRole("alert");

test.describe("Acceso al panel @admin", () => {
  test("sin sesión, /admin redirige al login conservando el destino", async ({ page }) => {
    await page.goto("/admin?fecha=2030-01-07");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%3Ffecha%3D2030-01-07$/);
    await expect(page.getByRole("heading", { level: 1, name: "Panel de citas" })).toBeVisible();
  });

  test("TC-015 credenciales válidas dan acceso y vuelven al destino pedido", async ({ page }) => {
    await page.goto("/admin?fecha=2030-01-07");
    await login(page, ADMIN_USER);

    await expect(page).toHaveURL("/admin?fecha=2030-01-07");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("7 de enero");
  });

  test("TC-016 credenciales inválidas: mensaje genérico, sin revelar si el correo existe", async ({ page }) => {
    await page.goto("/admin/login");

    await login(page, { email: ADMIN_USER.email, password: "contraseña-incorrecta" });
    await expect(loginError(page)).toHaveText("Correo o contraseña incorrectos.");

    await login(page, { email: `nadie-${randomUUID().slice(0, 6)}@barberia.test`, password: TEST_PASSWORD });
    await expect(loginError(page)).toHaveText("Correo o contraseña incorrectos.");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("una cuenta sin rol de administrador no entra", async ({ page }) => {
    await page.goto("/admin/login");
    await login(page, STAFF_USER);

    await expect(loginError(page)).toHaveText("Esta cuenta no tiene acceso al panel.");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/); // the session was closed
  });

  test("un parámetro next externo no provoca una redirección abierta", async ({ page }) => {
    await page.goto(`/admin/login?next=${encodeURIComponent("https://evil.example/")}`);
    await login(page, ADMIN_USER);
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("retirar el rol bloquea el panel en la siguiente petición", async ({ page }) => {
    const temp = { email: `e2e-temp-${randomUUID().slice(0, 8)}@barberia.test`, password: TEST_PASSWORD };
    const id = await ensureUser(temp, { admin: true });
    try {
      await page.goto("/admin/login");
      await login(page, temp);
      await expect(page).toHaveURL(/\/admin$/);

      await query("update profiles set active = false where id = $1", [id]);
      await page.reload();

      await expect(page.getByRole("heading", { level: 1, name: "Sin acceso al panel" })).toBeVisible();
      await expect(page.getByRole("list", { name: "Citas del día" })).toHaveCount(0);
    } finally {
      await query("delete from auth.users where id = $1", [id]);
    }
  });

  test("Salir cierra la sesión solo en este dispositivo", async ({ page, browser }) => {
    // Own session on purpose: signing out the shared storage state would log out parallel tests.
    await page.goto("/admin/login");
    await login(page, ADMIN_USER);
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);

    // Another device of the same admin stays signed in (regression: global sign-out).
    const otherDevice = await browser.newContext({ storageState: ADMIN_STORAGE_STATE });
    const other = await otherDevice.newPage();
    await other.goto("/admin");
    await expect(other).toHaveURL(/\/admin$/);
    await otherDevice.close();
  });
});

test.describe("Agenda @admin", () => {
  test.use({ storageState: ADMIN_STORAGE_STATE });

  /** Two bookings for a fresh Sunday-only barber; the agenda is filtered to that barber. */
  async function seedDay({ request, createBarber, settings }: { request: APIRequestContext } & Pick<TestFixtures, "createBarber" | "settings">) {
    const barber = await createBarber({ opens: "09:00", closes: "13:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const people = [customer({ name: `Ana ${randomUUID().slice(0, 4)}` }), customer({ name: `Luis ${randomUUID().slice(0, 4)}` })];
    const ids: string[] = [];
    for (const [i, time] of ["10:00", "11:00"].entries()) {
      const response = await request.post("/api/bookings", {
        data: bookingPayload({
          serviceId: service.id,
          barberId: barber.id,
          startsAt: zonedToInstant(sunday, time, settings.time_zone),
          customer: people[i],
        }),
      });
      expect(response.status()).toBe(201);
      ids.push((await response.json()).appointment.id);
    }
    return { barber, service, sunday, people, ids, url: `/admin?fecha=${sunday}&barbero=${barber.id}` };
  }

  test("ADM-003 muestra las citas del día y barbero elegidos, en orden", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    await page.goto(day.url);

    const list = page.getByRole("list", { name: "Citas del día" });
    await expect(list.getByRole("article")).toHaveCount(2);
    await expect(list.getByRole("article").nth(0)).toContainText(day.people[0].name);
    await expect(list.getByRole("article").nth(0)).toContainText("10:00");
    await expect(list.getByRole("article").nth(1)).toContainText(day.people[1].name);
    await expect(list.getByRole("article").nth(0).getByRole("link", { name: day.people[0].phone })).toHaveAttribute(
      "href",
      `tel:${day.people[0].phone}`,
    );
    await expect(page.getByText("2 citas activas")).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("filtrar desde el formulario actualiza la URL", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    await page.goto("/admin");

    await page.getByLabel("Fecha").fill(day.sunday);
    await page.getByLabel("Barbero").selectOption(day.barber.id);
    await page.getByRole("button", { name: "Ver agenda" }).click();

    await expect(page).toHaveURL(day.url);
    await expect(page.getByRole("list", { name: "Citas del día" }).getByRole("article")).toHaveCount(2);
  });

  test("TC-017 completar una cita ya empezada persiste y queda en el historial", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    // Only an appointment that has started can be completed (DC-02): move the first one to "now".
    const startedAt = await moveToStartedNow(day.ids[0]);
    const context = `${formatTime(startedAt, settings.time_zone)} ${day.people[0].name}`;
    await page.goto(`/admin?fecha=${localDateOf(startedAt, settings.time_zone)}&barbero=${day.barber.id}`);

    const card = page.getByRole("article", { name: new RegExp(day.people[0].name) });
    await expect(card.getByText("Confirmada", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Marcar completada · ${context}` }).click();
    await expect(card.getByText("Completada", { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("article", { name: new RegExp(day.people[0].name) }).getByText("Completada", { exact: true })).toBeVisible();
    const [row] = await query<{ status: string }>("select status from appointments where id = $1", [day.ids[0]]);
    expect(row.status).toBe("completed");

    await page.getByRole("link", { name: `Ver detalle · ${context}` }).click();
    await expect(page.getByRole("region", { name: "Historial" })).toContainText("Reservada en línea");
    await expect(page.getByRole("region", { name: "Historial" })).toContainText("Confirmada → Completada");
    await expect(page.getByText("no admite más cambios")).toBeVisible();
  });

  test("DC-02 una cita futura no ofrece 'Marcar completada', pero sí cancelar", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    const context = `10:00 ${day.people[0].name}`;

    await page.goto(day.url);
    const card = page.getByRole("article", { name: new RegExp(day.people[0].name) });
    await expect(card.getByText("Confirmada", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: `Cancelar cita · ${context}` })).toBeVisible();
    await expect(page.getByRole("button", { name: `Marcar completada · ${context}` })).toHaveCount(0);

    await page.goto(`/admin/citas/${day.ids[0]}`);
    await expect(page.getByRole("button", { name: /Cancelar cita/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Marcar completada/ })).toHaveCount(0);
  });

  test("DC-01 el panel muestra en cada cita el nombre y correo con que se reservó", async ({ page, request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "18:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const phone = customer().phone;
    const book = async (time: string, person: ReturnType<typeof customer>) => {
      const response = await request.post("/api/bookings", {
        data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt: zonedToInstant(sunday, time, settings.time_zone), customer: person }),
      });
      expect(response.status()).toBe(201);
      return (await response.json()).appointment.id as string;
    };

    const mariaId = await book("10:00", customer({ name: "María Original", phone, email: "maria@ejemplo.test" }));
    const otherId = await book("13:00", customer({ name: "Atacante Anónimo", phone, email: "atacante@ejemplo.test" }));

    await page.goto(`/admin/citas/${mariaId}`);
    await expect(page.getByRole("heading", { level: 1, name: "María Original" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText("maria@ejemplo.test");
    await expect(page.getByRole("main")).not.toContainText("atacante@ejemplo.test");

    await page.goto(`/admin/citas/${otherId}`);
    await expect(page.getByRole("heading", { level: 1, name: "Atacante Anónimo" })).toBeVisible();

    await page.goto(`/admin?fecha=${sunday}&barbero=${barber.id}`);
    const list = page.getByRole("list", { name: "Citas del día" });
    await expect(list.getByRole("article").nth(0)).toContainText("María Original");
    await expect(list.getByRole("article").nth(1)).toContainText("Atacante Anónimo");
  });

  test("TC-018 cancelar pide confirmación, persiste y libera el horario", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    const context = `10:00 ${day.people[0].name}`;
    const freeTimes = async () =>
      ((await (
        await request.get("/api/availability", { params: { service: day.service.id, barber: day.barber.id, date: day.sunday } })
      ).json()) as { slots: { time: string }[] }).slots.map((s) => s.time);

    expect(await freeTimes()).not.toContain("10:00");
    await page.goto(day.url);

    await page.getByRole("button", { name: `Cancelar cita · ${context}` }).click();
    // First click only arms it; nothing changed yet.
    const [before] = await query<{ status: string }>("select status from appointments where id = $1", [day.ids[0]]);
    expect(before.status).toBe("confirmed");

    await page.getByRole("button", { name: `Sí, cancelar · ${context}` }).click();
    await expect(page.getByRole("article", { name: new RegExp(day.people[0].name) }).getByText("Cancelada", { exact: true })).toBeVisible();
    await expect(page.getByText("1 cita activa")).toBeVisible();

    expect(await freeTimes()).toContain("10:00");
  });

  test("el detalle muestra los datos de contacto del cliente", async ({ page, request, createBarber, settings }) => {
    const day = await seedDay({ request, createBarber, settings });
    await page.goto(`/admin/citas/${day.ids[1]}`);

    await expect(page.getByRole("heading", { level: 1, name: day.people[1].name })).toBeVisible();
    await expect(page.getByRole("link", { name: day.people[1].phone })).toHaveAttribute("href", `tel:${day.people[1].phone}`);
    await expect(page.getByRole("main")).toContainText(day.barber.name);
    await expectNoHorizontalOverflow(page);
  });

  test("un id inexistente muestra 'Cita no encontrada'", async ({ page }) => {
    await page.goto(`/admin/citas/${randomUUID()}`);
    await expect(page.getByRole("heading", { name: "Cita no encontrada" })).toBeVisible();
  });

  test("UX-004 agenda y detalle sin violaciones WCAG detectables", async ({ page, request, createBarber, settings }, testInfo) => {
    test.skip(!["mobile-360", "desktop-1440"].includes(testInfo.project.name), "solo en 360 y 1440");
    const day = await seedDay({ request, createBarber, settings });
    const violations = async () => {
      await waitForAnimations(page);
      return (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
      );
    };

    await page.goto(day.url);
    await expect(page.getByRole("list", { name: "Citas del día" })).toBeVisible();
    expect(await violations()).toEqual([]);

    await page.goto(`/admin/citas/${day.ids[0]}`);
    await expect(page.getByRole("region", { name: "Historial" })).toBeVisible();
    expect(await violations()).toEqual([]);
  });
});
