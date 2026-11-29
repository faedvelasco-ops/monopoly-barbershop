import { expect, test } from "@playwright/test";
import { AppNav } from "../pages/app-nav";
import { expectNoHorizontalOverflow } from "../support/layout";

test.describe("Shell del sitio @smoke", () => {
  test("TC-001 la home carga con título y CTA de reserva", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // First CTA in reading order is the hero card one.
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
  ] as const) {
    test(`TC-002 navega a ${label}`, async ({ page }) => {
      await page.goto("/");
      await new AppNav(page).goTo(label);

      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }

  test("el enlace activo se marca con aria-current", async ({ page }) => {
    await page.goto("/servicios");

    await expect(new AppNav(page).tab("Servicios")).toHaveAttribute(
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

// The hamburger menu was replaced by the app tab bar / sidebar (UX redesign);
// its coverage (visibility per viewport, active state, keyboard access) moved
// to tests/e2e/app-shell.spec.ts.
