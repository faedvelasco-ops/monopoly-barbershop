import { expect, type Page } from "@playwright/test";

/** UX-003: no accidental horizontal scroll in supported viewports. */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(0);
}

export function isMobileViewport(page: Page) {
  return (page.viewportSize()?.width ?? 1280) < 768;
}
