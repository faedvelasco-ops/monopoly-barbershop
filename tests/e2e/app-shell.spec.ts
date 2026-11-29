import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { zonedToInstant } from "@/features/availability/local-time";
import { AppNav, hasBottomBar } from "../pages/app-nav";
import { BookingPage } from "../pages/booking-page";
import { uniquePhone, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { expectNoHorizontalOverflow, waitForAnimations } from "../support/layout";

/**
 * Acceptance criteria of the mobile-app redesign (AC-1 … AC-10).
 * Form fields are located by role: with Cache Components a visited screen
 * (e.g. Perfil) stays hidden in the DOM, and getByLabel would also match it.
 * "Mis citas" and "Perfil" keep data on the device only (decision D-018).
 */

const SCREENS = [
  { tab: "Inicio", path: "/", heading: /^Hola/ },
  { tab: "Mis citas", path: "/mis-citas", heading: "Mis citas" },
  { tab: "Servicios", path: "/servicios", heading: "Servicios" },
  { tab: "Perfil", path: "/perfil", heading: "Perfil" },
] as const;

/** Distance between the bottom of `locator` and the top of the tab bar (≥ 0 = not covered). */
async function clearanceAboveTabBar(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const element = [...document.querySelectorAll(sel)].at(-1) as HTMLElement;
    const bar = document.querySelector('nav[aria-label="Principal"]')!.closest("aside")!;
    return bar.getBoundingClientRect().top - element.getBoundingClientRect().bottom;
  }, selector);
}

test.describe("Navegación de la app @app", () => {
  test("AC-1 la barra inferior permanece fija durante el desplazamiento", async ({ page }) => {
    test.skip(!hasBottomBar(page), "barra inferior solo por debajo de 1024 px");
    await page.goto("/");
    const nav = new AppNav(page).nav;
    await expect(nav).toBeVisible();
    const viewportHeight = page.viewportSize()!.height;

    const before = (await nav.boundingBox())!;
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const after = (await nav.boundingBox())!;

    expect(after.y).toBe(before.y);
    expect(after.y + after.height).toBeGreaterThan(viewportHeight - 40); // anchored to the bottom edge
    await expect(nav).toBeInViewport();
  });

  test("AC-2 los cinco elementos navegan y marcan la sección activa", async ({ page }) => {
    await page.goto("/");
    const nav = new AppNav(page);
    await expect(nav.nav.getByRole("link")).toHaveCount(5);

    for (const screen of SCREENS) {
      await nav.tab(screen.tab).click();
      await expect(page).toHaveURL(screen.path);
      await expect(page.getByRole("heading", { level: 1, name: screen.heading })).toBeVisible();
      await expect(nav.tab(screen.tab)).toHaveAttribute("aria-current", "page");
      await expectNoHorizontalOverflow(page);
    }

    await nav.tab("Reservar").click();
    await expect(page).toHaveURL("/reservar");
    await expect(page.getByRole("heading", { level: 1, name: "Reservar cita" })).toBeVisible();
  });

  test("AC-3 el botón central abre el flujo de reserva existente a pantalla completa", async ({ page }) => {
    await page.goto("/servicios");
    await new AppNav(page).tab("Reservar").click();

    const booking = new BookingPage(page);
    await expect(booking.stepHeading("Elige un servicio")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Progreso de la reserva" })).toContainText("Paso 1 de 4");
    // Full-screen flow: no tab bar competing with its own Back/Continue bar…
    await expect(page.getByRole("navigation", { name: "Principal" })).toHaveCount(0);
    // …and a way out.
    await page.getByRole("link", { name: "Cerrar la reserva" }).click();
    await expect(page).toHaveURL("/");
    await expect(new AppNav(page).nav).toBeVisible();
  });

  test("el botón central es accesible por teclado", async ({ page }) => {
    await page.goto("/");
    const reservar = new AppNav(page).tab("Reservar");
    await reservar.focus();
    await expect(reservar).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/reservar");
  });

  test("AC-9 en escritorio la navegación es lateral y no tapa el contenido", async ({ page }) => {
    test.skip(hasBottomBar(page), "solo a partir de 1024 px");
    await page.goto("/");
    const nav = (await new AppNav(page).nav.boundingBox())!;
    const main = (await page.getByRole("main").boundingBox())!;
    const heading = (await page.getByRole("heading", { level: 1 }).boundingBox())!;

    expect(nav.x).toBeLessThan(40); // left side
    expect(nav.height).toBeGreaterThan(200); // vertical list, not a bottom bar
    expect(heading.x).toBeGreaterThanOrEqual(nav.x + nav.width); // content starts right of it
    expect(main.width).toBeGreaterThan(0);
  });

  test("AC-10 el contenido final no queda oculto bajo la barra inferior", async ({ page }) => {
    test.skip(!hasBottomBar(page), "barra inferior solo por debajo de 1024 px");
    for (const [path, lastSelector] of [
      ["/", 'main [role="note"]'],
      ["/perfil", 'main nav[aria-label="Más opciones"]'],
      ["/servicios", "main article"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // Scroll on every attempt: Perfil grows after hydration (device data), so one early scroll can fall short.
      await expect
        .poll(
          async () => {
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
            return clearanceAboveTabBar(page, lastSelector);
          },
          { message: path },
        )
        .toBeGreaterThanOrEqual(0);
    }
  });

  test("respeta el área segura del dispositivo (viewport-fit=cover)", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
  });

  test("AC-8 no hay errores de consola al recorrer las secciones", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    const nav = new AppNav(page);
    for (const screen of SCREENS) {
      await nav.tab(screen.tab).click();
      await expect(page.getByRole("heading", { level: 1, name: screen.heading })).toBeVisible();
    }
    await nav.tab("Reservar").click();
    await expect(new BookingPage(page).stepHeading("Elige un servicio")).toBeVisible();

    expect(errors).toEqual([]);
  });
});

test.describe("Reserva, Mis citas y Perfil en el dispositivo @app @booking", () => {
  test("AC-4/AC-5 reserva completa desde el botón central; la cita aparece en Mis citas y en Inicio", async ({
    page,
    createBarber,
    settings,
  }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);

    await page.goto("/mis-citas");
    await expect(page.getByRole("status")).toContainText("Aún no tienes citas");

    await new AppNav(page).tab("Reservar").click();
    await booking.chooseService("Corte clásico");
    await booking.chooseBarber(barber.name);
    await booking.chooseDateTime(sunday, "10:30");
    await booking.fillDetails({ name: "Cliente App", phone: uniquePhone() });
    await booking.confirmButton.click();
    await expect(page.getByRole("region", { name: "¡Cita confirmada!" })).toBeVisible();

    // Persisted for real through the existing API…
    const rows = await query("select id from appointments where barber_id = $1 and starts_at = $2", [
      barber.id,
      zonedToInstant(sunday, "10:30", settings.time_zone).toISOString(),
    ]);
    expect(rows).toHaveLength(1);

    // …and remembered on this device.
    await page.getByRole("link", { name: "Ver mis citas" }).click();
    await expect(page).toHaveURL("/mis-citas");
    const upcoming = page.getByRole("region", { name: "Próximas" });
    await expect(upcoming.getByRole("article", { name: "Corte clásico" })).toContainText(barber.name);
    await expect(upcoming.getByRole("article", { name: "Corte clásico" })).toContainText("10:30");

    await new AppNav(page).tab("Inicio").click();
    await expect(page.getByRole("region", { name: "Tu próxima cita" })).toContainText("Corte clásico");
  });

  test("AC-6 los datos del perfil se guardan, rellenan la reserva y se pueden borrar", async ({ page, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const phone = "55 1234 5678";

    await page.goto("/perfil");
    await page.getByRole("textbox", { name: "Nombre" }).fill("Ana López");
    await page.getByRole("textbox", { name: "Teléfono" }).fill(phone);
    await page.getByRole("textbox", { name: "Correo (opcional)" }).fill("ana@ejemplo.test");
    await page.getByRole("button", { name: "Guardar en este dispositivo" }).click();
    await expect(page.getByRole("status")).toContainText("Datos guardados");

    await page.reload();
    await expect(page.getByRole("textbox", { name: "Nombre" })).toHaveValue("Ana López");
    await new AppNav(page).tab("Inicio").click();
    await expect(page.getByRole("heading", { level: 1, name: "Hola, Ana" })).toBeVisible();

    // The existing flow, prefilled — nothing submitted yet.
    const booking = new BookingPage(page);
    await new AppNav(page).tab("Reservar").click();
    await booking.chooseService("Corte clásico");
    await booking.chooseBarber(barber.name);
    await booking.chooseDateTime(sunday, "09:00");
    await expect(page.getByRole("textbox", { name: "Nombre" })).toHaveValue("Ana López");
    await expect(page.getByRole("textbox", { name: "Teléfono" })).toHaveValue(phone);
    await expect(page.getByRole("textbox", { name: "Correo (opcional)" })).toHaveValue("ana@ejemplo.test");

    await page.getByRole("link", { name: "Cerrar la reserva" }).click();
    await new AppNav(page).tab("Perfil").click();
    await page.getByRole("button", { name: "Borrar mis datos de este dispositivo" }).click();
    await page.getByRole("button", { name: "Sí, borrar mis datos" }).click();
    await expect(page.getByRole("textbox", { name: "Nombre" })).toHaveValue("");
    await expect(page.getByRole("status")).toContainText("Se borraron");
  });

  test("el perfil valida los datos igual que la reserva", async ({ page }) => {
    await page.goto("/perfil");
    await page.getByRole("textbox", { name: "Nombre" }).fill("A");
    await page.getByRole("textbox", { name: "Teléfono" }).fill("12");
    await page.getByRole("button", { name: "Guardar en este dispositivo" }).click();

    await expect(page.getByRole("textbox", { name: "Nombre" })).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("textbox", { name: "Teléfono" })).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("status")).toHaveCount(0);
  });

  test("AC-7 el acceso del personal sigue llegando al login del panel", async ({ page }) => {
    await page.goto("/perfil");
    await page.getByRole("link", { name: "Acceso para el personal" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { level: 1, name: "Panel de citas" })).toBeVisible();
  });

  test("UX-004 Mis citas y Perfil sin violaciones WCAG detectables", async ({ page }, testInfo) => {
    test.skip(!["mobile-360", "desktop-1440"].includes(testInfo.project.name), "solo en 360 y 1440");
    for (const path of ["/mis-citas", "/perfil"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await waitForAnimations(page);
      const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations;
      expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    }
  });
});

/**
 * D-019: the academic credits footer depends on a build-time flag. Run the suite
 * against a build made with NEXT_PUBLIC_ACADEMIC_FOOTER=1 (and the same variable
 * in the test process) to check the "on" state; without it, the "off" state.
 */
test.describe("Pie de página académico @app", () => {
  const enabled = process.env.NEXT_PUBLIC_ACADEMIC_FOOTER === "1";

  test(`${enabled ? "se muestra" : "no se muestra"} según NEXT_PUBLIC_ACADEMIC_FOOTER`, async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /^Hola/ })).toBeVisible();
    const footer = page.getByRole("contentinfo");

    if (!enabled) {
      await expect(footer).toHaveCount(0);
      return;
    }
    await expect(footer).toBeVisible();
    for (const label of ["Alumno", "Materia", "Profesor", "Calendario"]) {
      await expect(footer.getByRole("term").filter({ hasText: label })).toBeVisible();
    }
    await expect(footer.getByRole("img", { name: /Logo de CUCEI/ })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    if (hasBottomBar(page)) expect(await clearanceAboveTabBar(page, "footer")).toBeGreaterThanOrEqual(0);
    await expectNoHorizontalOverflow(page);
  });

  test("no aparece dentro del flujo de reserva", async ({ page }) => {
    const booking = new BookingPage(page);
    await booking.open();
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
  });
});

test.describe("Identidad y contacto del negocio @app", () => {
  test("Inicio muestra el logo y Contacto enlaza teléfono, WhatsApp, Instagram y mapa", async ({ page }) => {
    await page.goto("/");
    const logo = page.getByRole("region", { name: "Reserva rápida" }).getByRole("img", { name: "Logo de Monopoly's Barbershop" });
    await expect(logo).toBeVisible();
    expect(await logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    await page.goto("/contacto");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Contacto" })).toBeVisible();
    await expect(main.getByRole("link", { name: "+52 33 3385 1597" })).toHaveAttribute("href", "tel:+523333851597");
    await expect(main.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", "https://wa.me/523333851597");
    await expect(main.getByRole("link", { name: "@monopolybarbershopp" })).toHaveAttribute("href", "https://instagram.com/monopolybarbershopp");
    await expect(main.getByRole("link", { name: /Cómo llegar/ })).toHaveAttribute("href", /Francisco%20Silva%20Romero%2090/);
  });
});
