import { expect, test } from "@playwright/test";
import { SiteNav } from "../pages/site-nav";
import { expectNoHorizontalOverflow, isMobileViewport } from "../support/layout";

test.describe("Shell del sitio @smoke", () => {
  test("TC-001 la home carga con título y CTA de reserva", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // First CTA in reading order is the hero one; the closing banner repeats it.
    await expect(page.getByRole("main").getByRole("link", { name: "Reservar cita" }).first()).toBeVisible();
  });

  test("TC-003 no hay scroll horizontal", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  for (const { label, path, heading } of [
    { label: "Servicios", path: "/servicios", heading: "Servicios" },
    { label: "Contacto", path: "/contacto", heading: "Contacto" },
  ]) {
    test(`TC-002 navega a ${label}`, async ({ page }) => {
      await page.goto("/");
      await new SiteNav(page).goTo(label);

      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }

  test("el enlace activo se marca con aria-current", async ({ page }) => {
    await page.goto("/servicios");
    const nav = new SiteNav(page);
    if (isMobileViewport(page)) await nav.openMobileMenu();
    const scope = isMobileViewport(page) ? nav.mobileMenu : nav.primaryNav;

    await expect(scope.getByRole("link", { name: "Servicios", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("el salto al contenido es el primer elemento enfocable", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  });
});

test.describe("Menú móvil @smoke", () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobileViewport(page), "solo aplica a viewports móviles");
  });

  test("abre, expone aria-expanded y cierra con Escape", async ({ page }) => {
    await page.goto("/");
    const nav = new SiteNav(page);

    await expect(nav.primaryNav).toBeHidden();
    // The header CTA moves into the menu on mobile to keep the bar uncluttered.
    await expect(page.getByRole("banner").getByRole("link", { name: "Reservar cita" })).toBeHidden();
    await expect(nav.menuButton).toHaveAttribute("aria-expanded", "false");

    await nav.openMobileMenu();
    await expect(nav.menuButton).toHaveAttribute("aria-expanded", "true");
    await expectNoHorizontalOverflow(page);

    await page.keyboard.press("Escape");
    await expect(nav.mobileMenu).toBeHidden();
    await expect(nav.menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("se cierra al elegir un destino", async ({ page }) => {
    await page.goto("/");
    const nav = new SiteNav(page);
    await nav.goTo("Contacto");

    await expect(page).toHaveURL("/contacto");
    await expect(nav.mobileMenu).toBeHidden();
  });
});
