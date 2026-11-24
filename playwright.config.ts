import { defineConfig, devices } from "@playwright/test";

// Local Supabase credentials (pnpm db:env). In CI they come from the environment.
try {
  process.loadEnvFile(".env.local");
} catch {
  // no .env.local: rely on the environment
}

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const isCI = !!process.env.CI;

/** Viewports from docs/QA_STRATEGY.md §8. All Chromium until Sprint 4. */
const viewports = {
  "mobile-360": { width: 360, height: 800 },
  "mobile-390": { width: 390, height: 844 },
  "tablet-768": { width: 768, height: 1024 },
  "desktop-1440": { width: 1440, height: 900 },
} as const;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["html", { open: "never" }], ["github"], ["list"]] : [["html", { open: "never" }], ["list"]],
  use: {
    baseURL,
    locale: "es",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    // Creates test accounts and stores the admin session (tests/.auth, git-ignored).
    { name: "setup", testMatch: "setup/**/*.setup.ts", use: { ...devices["Desktop Chrome"] } },
    // HTTP/DB contract tests: no browser viewport involved, run once.
    { name: "api", testMatch: "api/**/*.spec.ts", dependencies: ["setup"] },
    ...Object.entries(viewports).map(([name, viewport]) => ({
      name,
      testMatch: "e2e/**/*.spec.ts",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        viewport,
        isMobile: viewport.width < 768,
        hasTouch: viewport.width < 768,
      },
    })),
  ],
  // Locally reuse `pnpm dev` if running; CI runs against a production build.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: isCI ? `pnpm start --port ${PORT}` : `pnpm dev --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});
