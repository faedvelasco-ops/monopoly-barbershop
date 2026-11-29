import { expect, test } from "@playwright/test";
import { siteConfig } from "@/config/site";
import { formatDuration, formatPrice } from "@/features/catalog/format";
import { expectNoHorizontalOverflow } from "../support/layout";
import { getSeedBarbers, getSeedHoursRows, getSeedServices } from "../support/seed";

// Expectations come from the seeded database (supabase/seed.sql).
// Assertions target seed rows by name: API tests create temporary barbers in
// parallel, so "exactly N barbers" would be racy.

test.describe("Catálogo de servicios @catalog", () => {
  test("TC-004 muestra todos los servicios activos y ninguno inactivo", async ({ page }) => {
    const services = await getSeedServices();
    await page.goto("/servicios");
    const main = page.getByRole("main");

    for (const service of services.filter((s) => s.active)) {
      await expect(main.getByRole("article", { name: service.name, exact: true })).toBeVisible();
    }
    for (const service of services.filter((s) => !s.active)) {
      await expect(main.getByRole("article", { name: service.name, exact: true })).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
  });

  test("TC-005 cada servicio muestra su precio y duración configurados", async ({ page }) => {
    const services = (await getSeedServices()).filter((s) => s.active);
    await page.goto("/servicios");

    for (const service of services) {
      const card = page.getByRole("article", { name: service.name, exact: true });
      await expect(card).toContainText(formatPrice(service.price_cents, siteConfig.currency, siteConfig.numberLocale));
      await expect(card).toContainText(formatDuration(service.duration_minutes));
    }
  });

  test("el botón de reservar de un servicio lleva el servicio preseleccionado", async ({ page }) => {
    const [service] = (await getSeedServices()).filter((s) => s.active);
    await page.goto("/servicios");
    await page.getByRole("link", { name: `Reservar ${service.name}`, exact: true }).click();

    await expect(page).toHaveURL(`/reservar?servicio=${service.slug}`);
  });

  test("marca el contenido como provisional", async ({ page }) => {
    await page.goto("/servicios");
    await expect(page.getByRole("note")).toContainText(/de ejemplo/i);
  });
});

test.describe("Barberos @catalog", () => {
  test("TC-006 solo muestra perfiles activos", async ({ page }) => {
    const barbers = await getSeedBarbers();
    await page.goto("/barberos");
    const main = page.getByRole("main");

    for (const barber of barbers.filter((b) => b.active)) {
      await expect(main.getByRole("article", { name: barber.display_name, exact: true })).toBeVisible();
    }
    for (const barber of barbers.filter((b) => !b.active)) {
      await expect(main.getByRole("article", { name: barber.display_name, exact: true })).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Home @catalog", () => {
  test("presenta servicios destacados y enlaza al catálogo completo", async ({ page }) => {
    const featured = (await getSeedServices()).filter((s) => s.active && s.featured);
    await page.goto("/");
    const section = page.getByRole("region", { name: "Lo más pedido" });

    await expect(section.getByRole("article")).toHaveCount(featured.length);

    await section.getByRole("link", { name: "Ver todos los servicios" }).click();
    await expect(page).toHaveURL("/servicios");
  });

  test("muestra el horario y los barberos", async ({ page }) => {
    const [firstBarber] = (await getSeedBarbers()).filter((b) => b.active);
    await page.goto("/");
    const hours = page.getByRole("region", { name: "Horario y ubicación" });
    for (const row of await getSeedHoursRows()) await expect(hours).toContainText(`${row.label}${row.hours}`);
    await expect(
      page.getByRole("region", { name: "Manos expertas" }).getByRole("article", { name: firstBarber.display_name, exact: true }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Contacto @catalog", () => {
  test("ofrece teléfono, WhatsApp y horario accionables", async ({ page }) => {
    await page.goto("/contacto");
    const main = page.getByRole("main");

    await expect(main.getByRole("link", { name: /^\+\d[\d\s]+$/ })).toHaveAttribute("href", /^tel:\+\d+$/);
    await expect(main.getByRole("link", { name: /whatsapp/i })).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+$/);
    for (const row of await getSeedHoursRows()) {
      await expect(main.getByRole("region", { name: "Horario" })).toContainText(`${row.label}${row.hours}`);
    }
    await expectNoHorizontalOverflow(page);
  });
});
