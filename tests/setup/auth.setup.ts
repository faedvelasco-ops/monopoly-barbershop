import { expect, test as setup } from "@playwright/test";
import { ADMIN_STORAGE_STATE, ADMIN_USER, STAFF_USER, ensureUser } from "../support/users";

/**
 * Runs once before the browser projects: creates the test accounts and signs
 * the admin in through the real login form, saving the session for reuse.
 */
setup("cuentas de prueba y sesión de administrador", async ({ page }) => {
  await ensureUser(ADMIN_USER, { admin: true });
  await ensureUser(STAFF_USER, { admin: false });

  await page.goto("/admin/login");
  await page.getByLabel("Correo").fill(ADMIN_USER.email);
  await page.getByLabel("Contraseña").fill(ADMIN_USER.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);

  await page.context().storageState({ path: ADMIN_STORAGE_STATE });
});
