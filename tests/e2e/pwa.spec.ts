import { expect, test } from "@playwright/test";
import { runOnlyOnDesktop } from "../support/projects";

type Manifest = {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  theme_color: string;
  background_color: string;
  icons: { src: string; sizes: string; type: string; purpose?: string }[];
};

test.describe("PWA @pwa", () => {
  test.beforeEach(({}, testInfo) => runOnlyOnDesktop(testInfo));

  test("TC-019 la página enlaza un manifest válido con los campos requeridos", async ({ page, request }) => {
    await page.goto("/");
    const href = await page.locator('head link[rel="manifest"]').getAttribute("href");
    expect(href).toBeTruthy();

    const response = await request.get(href!);
    expect(response.ok()).toBe(true);
    const manifest = (await response.json()) as Manifest;

    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);

    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  test("PWA-002 todos los iconos del manifest existen y son PNG", async ({ request }) => {
    const manifest = (await (await request.get("/manifest.webmanifest")).json()) as Manifest;

    for (const icon of manifest.icons) {
      const response = await request.get(icon.src);
      expect(response.status(), icon.src).toBe(200);
      expect(response.headers()["content-type"], icon.src).toBe("image/png");
    }
  });

  test("expone theme-color e icono para iOS", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0b0b0c");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", /apple-icon/);
  });
});
