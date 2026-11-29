import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { waitForAnimations } from "../support/layout";

const routes = ["/", "/servicios", "/barberos", "/contacto", "/reservar"];

test.describe("Accesibilidad automática @a11y", () => {
  test.beforeEach(({}, testInfo) => {
    // Smallest phone and desktop cover both navigation layouts.
    test.skip(!["mobile-360", "desktop-1440"].includes(testInfo.project.name), "solo en 360 y 1440");
  });

  for (const route of routes) {
    test(`UX-004 ${route} no tiene violaciones WCAG A/AA detectables`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      await waitForAnimations(page);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();

      const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodo(s) — ${v.help}`);
      expect(summary).toEqual([]);
    });
  }
});
