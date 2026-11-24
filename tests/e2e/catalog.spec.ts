import { expect, test } from "@playwright/test";
import { siteConfig } from "@/config/site";
import { formatDuration, formatPrice } from "@/features/catalog/format";
import { placeholderBarbers, placeholderServices } from "@/features/catalog/placeholder-data";
import { expectNoHorizontalOverflow } from "../support/layout";

// Until Sprint 2 the placeholder module is the catalog's source of truth.
// From Sprint 2 these expectations will come from seeded test data instead.
const activeServices = placeholderServices.filter((s) => s.active);
const inactiveServices = placeholderServices.filter((s) => !s.active);
const activeBarbers = placeholderBarbers.filter((b) => b.active);
const inactiveBarbers = placeholderBarbers.filter((b) => !b.active);

test.describe("Catálogo de servicios @catalog", () => {
  test("TC-004 muestra todos los servicios activos y ninguno inactivo", async ({ page }) => {
    await page.goto("/servicios");
    const main = page.getByRole("main");

    await expect(main.getByRole("article")).toHaveCount(activeServices.length);
    for (const service of inactiveServices) {
      await expect(main.getByRole("article", { name: service.name })).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
  });

  test("TC-005 cada servicio muestra su precio y duración configurados", async ({ page }) => {
    await page.goto("/servicios");

    for (const service of activeServices) {
      const card = page.getByRole("article", { name: service.name, exact: true });
      await expect(card).toContainText(formatPrice(service.priceCents, siteConfig.currency, siteConfig.numberLocale));
      await expect(card).toContainText(formatDuration(service.durationMinutes));
    }
  });

  test("el botón de reservar de un servicio lleva el servicio preseleccionado", async ({ page }) => {
    const [service] = activeServices;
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
    await page.goto("/barberos");
    const main = page.getByRole("main");

    for (const barber of activeBarbers) {
      await expect(main.getByRole("article", { name: barber.name, exact: true })).toBeVisible();
    }
    for (const barber of inactiveBarbers) {
      await expect(main.getByRole("article", { name: barber.name, exact: true })).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Home @catalog", () => {
  test("presenta servicios destacados y enlaza al catálogo completo", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "Lo más pedido" });

    const featured = activeServices.filter((s) => s.featured);
    await expect(section.getByRole("article")).toHaveCount(featured.length);

    await section.getByRole("link", { name: "Ver todos los servicios" }).click();
    await expect(page).toHaveURL("/servicios");
  });

  test("muestra el horario y los barberos", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Horario y ubicación" }).getByText("Cerrado")).toBeVisible();
    await expect(page.getByRole("region", { name: "Manos expertas" }).getByRole("article")).toHaveCount(activeBarbers.length);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Contacto @catalog", () => {
  test("ofrece teléfono, WhatsApp y horario accionables", async ({ page }) => {
    await page.goto("/contacto");
    const main = page.getByRole("main");

    await expect(main.getByRole("link", { name: /^\+\d[\d\s]+$/ })).toHaveAttribute("href", /^tel:\+\d+$/);
    await expect(main.getByRole("link", { name: /whatsapp/i })).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+$/);
    await expect(main.getByRole("region", { name: "Horario" })).toContainText("Lun – Vie");
    await expectNoHorizontalOverflow(page);
  });
});
