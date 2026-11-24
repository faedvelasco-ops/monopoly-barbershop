import { expect, type Page } from "@playwright/test";
import { isMobileViewport } from "../support/layout";

/**
 * Hides the mobile-vs-desktop navigation difference so specs can just say
 * "go to Servicios" in every viewport project.
 */
export class SiteNav {
  constructor(private readonly page: Page) {}

  get menuButton() {
    return this.page.getByRole("button", { name: /abrir menú|cerrar menú/i });
  }

  get mobileMenu() {
    return this.page.getByRole("navigation", { name: "Menú móvil" });
  }

  get primaryNav() {
    return this.page.getByRole("navigation", { name: "Principal" });
  }

  async openMobileMenu() {
    await this.page.getByRole("button", { name: "Abrir menú" }).click();
    await expect(this.mobileMenu).toBeVisible();
  }

  async goTo(label: string) {
    if (isMobileViewport(this.page)) {
      await this.openMobileMenu();
      await this.mobileMenu.getByRole("link", { name: label, exact: true }).click();
    } else {
      await this.primaryNav.getByRole("link", { name: label, exact: true }).click();
    }
  }
}
