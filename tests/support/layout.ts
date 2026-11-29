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

/** Literal text as a "starts with" pattern (names like "Corte + barba" contain regex characters). */
export const startsWith = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);

/**
 * Resolves once finite CSS animations have finished. axe must not measure contrast
 * mid-fade: the page entrance animation starts at opacity 0 (flaky color-contrast).
 */
export async function waitForAnimations(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}
