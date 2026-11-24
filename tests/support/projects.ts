import { test, type TestInfo } from "@playwright/test";

/**
 * Viewport-independent checks (manifest, HTTP contracts) only need to run in
 * one project. Call at the top of a test or in beforeEach.
 */
export function runOnlyOnDesktop(testInfo: TestInfo) {
  test.skip(testInfo.project.name !== "desktop-1440", "independiente del viewport: se ejecuta solo en desktop-1440");
}
