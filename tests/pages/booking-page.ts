import { expect, type Page } from "@playwright/test";
import { formatLongDate } from "@/features/booking/format";
import { startsWith } from "../support/layout";

/** The /reservar wizard. Every interaction goes through accessible roles and names. */
export class BookingPage {
  constructor(readonly page: Page) {}

  async open(query = "") {
    await this.page.goto(`/reservar${query}`);
    await expect(this.page.getByRole("heading", { level: 1, name: "Reservar cita" })).toBeVisible();
  }

  stepHeading(name: string | RegExp) {
    return this.page.getByRole("heading", { level: 2, name });
  }

  get continueButton() {
    return this.page.getByRole("button", { name: "Continuar" });
  }

  get confirmButton() {
    return this.page.getByRole("button", { name: /confirmar cita|confirmando/i });
  }

  /** Scoped to <main>: Next.js adds its own role="alert" route announcer to <body>. */
  get alert() {
    return this.page.getByRole("main").getByRole("alert");
  }

  async chooseService(name: string) {
    await this.page.getByRole("radio", { name: startsWith(name) }).check();
    await this.continueButton.click();
    await expect(this.stepHeading("¿Con quién?")).toBeVisible();
  }

  async chooseBarber(name: string) {
    await this.page.getByRole("radio", { name: startsWith(name) }).check();
    await this.continueButton.click();
    await expect(this.stepHeading("Elige día y hora")).toBeVisible();
  }

  dateOption(date: string) {
    return this.page.getByRole("radio", { name: formatLongDate(date), exact: true });
  }

  /** The first enabled day in the strip: the one the wizard pre-selects (D-014). */
  get firstOpenDateOption() {
    return this.page.getByRole("group", { name: "Día" }).getByRole("radio", { disabled: false }).first();
  }

  timeOption(time: string) {
    return this.page.getByRole("radio", { name: time, exact: true });
  }

  async chooseDateTime(date: string, time: string) {
    await this.dateOption(date).check();
    await this.timeOption(time).check();
    await this.continueButton.click();
    await expect(this.stepHeading("Tus datos")).toBeVisible();
  }

  async fillDetails(customer: { name: string; phone: string; email?: string }) {
    // By role (visible only): other visited screens may stay hidden in the DOM (Cache Components).
    await this.page.getByRole("textbox", { name: "Nombre" }).fill(customer.name);
    await this.page.getByRole("textbox", { name: "Teléfono" }).fill(customer.phone);
    if (customer.email) await this.page.getByRole("textbox", { name: "Correo (opcional)" }).fill(customer.email);
  }
}
