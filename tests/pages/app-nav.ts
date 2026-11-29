import { expect, type Page } from "@playwright/test";
import { startsWith } from "../support/layout";

/** Bottom tab bar below the lg breakpoint (1024 px), left sidebar from there on. */
export const hasBottomBar = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;

const TABS = ["Inicio", "Mis citas", "Reservar", "Servicios", "Perfil"] as const;
type Tab = (typeof TABS)[number];
/** Secondary screens reached from Inicio's quick access cards. */
type QuickAccess = "Barberos" | "Contacto";

/**
 * The app's single navigation landmark ("Principal"), the same element in
 * every viewport, so specs can just say "go to Servicios".
 */
export class AppNav {
  constructor(private readonly page: Page) {}

  get nav() {
    return this.page.getByRole("navigation", { name: "Principal" });
  }

  tab(label: Tab) {
    return this.nav.getByRole("link", { name: label, exact: true });
  }

  async goTo(label: Tab | QuickAccess) {
    if ((TABS as readonly string[]).includes(label)) {
      await this.tab(label as Tab).click();
      return;
    }
    // Barberos / Contacto: not tabs, reached from Inicio's quick access.
    if (new URL(this.page.url()).pathname !== "/") {
      await this.tab("Inicio").click();
      await expect(this.page).toHaveURL("/");
    }
    await this.page
      .getByRole("region", { name: "Accesos rápidos" })
      .getByRole("link", { name: startsWith(label) })
      .click();
  }
}
