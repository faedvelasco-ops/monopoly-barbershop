import AxeBuilder from "@axe-core/playwright";
import { addDays } from "@/features/availability/local-time";
import { zonedToInstant } from "@/features/availability/local-time";
import { BookingPage } from "../pages/booking-page";
import { bookingPayload, uniquePhone, upcomingSundays } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { expectNoHorizontalOverflow, waitForAnimations } from "../support/layout";
import { getSeedService } from "../support/seed";

const SERVICE = "Corte clásico";

async function appointmentsAt(barberId: string, startsAt: Date) {
  return query<{ id: string; status: string }>(
    "select id, status from appointments where barber_id = $1 and starts_at = $2",
    [barberId, startsAt.toISOString()],
  );
}

test.describe("Flujo de reserva @booking", () => {
  test("TC-007 reserva completa desde la interfaz", async ({ page, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    // The date strip scrolls on its own; the page must not (regression: fieldset min-content width).
    await expect(booking.dateOption(sunday)).toBeVisible();
    await expectNoHorizontalOverflow(page);
    // The first open day is pre-selected and scrolled into view within the strip. It is not
    // necessarily `sunday` (which skips the next two days): on Saturdays it is tomorrow.
    await expect(booking.firstOpenDateOption).toBeChecked();
    await expect(booking.firstOpenDateOption).toBeInViewport({ ratio: 0.9 });
    await booking.chooseDateTime(sunday, "10:00");
    await expectNoHorizontalOverflow(page);

    await booking.fillDetails({ name: "Cliente E2E", phone: uniquePhone() });
    await booking.confirmButton.click();

    const confirmation = page.getByRole("region", { name: "¡Cita confirmada!" });
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText(barber.name);
    await expect(confirmation).toContainText(SERVICE);
    await expect(confirmation).toContainText("10:00");
    await expectNoHorizontalOverflow(page);

    const rows = await appointmentsAt(barber.id, zonedToInstant(sunday, "10:00", settings.time_zone));
    expect(rows).toEqual([expect.objectContaining({ status: "confirmed" })]);
  });

  test("el día y la hora elegidos se resaltan con el color de acento", async ({ page, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);
    const accent = "rgb(212, 176, 122)"; // --color-brass-400

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    // Chosen explicitly: the pre-selected day depends on today's date (tomorrow on Saturdays).
    await booking.dateOption(sunday).check();
    await booking.timeOption("10:00").check();

    // The visual state lives on the <label> wrapping each radio.
    const labelOf = (radio: ReturnType<BookingPage["timeOption"]>) => radio.locator("xpath=..");
    await expect(labelOf(booking.dateOption(sunday))).toHaveCSS("background-color", accent);
    await expect(labelOf(booking.timeOption("10:00"))).toHaveCSS("background-color", accent);
    await expect(labelOf(booking.timeOption("10:15"))).not.toHaveCSS("background-color", accent);
  });

  test("llegar desde un servicio lo deja preseleccionado", async ({ page }) => {
    const booking = new BookingPage(page);
    await booking.open("?servicio=corte-clasico");

    await expect(booking.stepHeading("¿Con quién?")).toBeVisible();
    await expect(page.getByRole("main")).toContainText(SERVICE);
  });

  test("los días sin horario del barbero aparecen deshabilitados", async ({ page, createBarber, settings }) => {
    const barber = await createBarber(); // works Sundays only
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);

    await expect(booking.dateOption(sunday)).toBeEnabled();
    await expect(page.getByRole("radio", { name: `${new Intl.DateTimeFormat("es", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${addDays(sunday, 1)}T00:00:00Z`))} (cerrado)` })).toBeDisabled();
  });

  test("TC-012 el formulario incompleto muestra errores y no crea la cita", async ({ page, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    await booking.chooseDateTime(sunday, "09:00");

    await page.getByLabel("Teléfono").fill("12");
    await booking.confirmButton.click();

    await expect(page.getByLabel("Nombre")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Nombre")).toBeFocused();
    await expect(page.getByText("Escribe tu nombre")).toBeVisible();
    await expect(page.getByLabel("Teléfono")).toHaveAttribute("aria-invalid", "true");
    await expect(booking.stepHeading("Tus datos")).toBeVisible();
    expect(await appointmentsAt(barber.id, zonedToInstant(sunday, "09:00", settings.time_zone))).toHaveLength(0);
  });

  test("TC-009 si otro cliente ocupa el horario, se avisa y se ofrece elegir otro", async ({ page, request, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const service = await getSeedService("corte-clasico");
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const startsAt = zonedToInstant(sunday, "11:00", settings.time_zone);
    const booking = new BookingPage(page);

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    await booking.chooseDateTime(sunday, "11:00");
    await booking.fillDetails({ name: "Cliente Lento", phone: uniquePhone() });

    // Someone else books the same slot while this customer is typing.
    const rival = await request.post("/api/bookings", { data: bookingPayload({ serviceId: service.id, barberId: barber.id, startsAt }) });
    expect(rival.status()).toBe(201);

    await booking.confirmButton.click();

    await expect(booking.alert).toContainText("acaba de ocuparse");
    await expect(booking.stepHeading("Elige día y hora")).toBeVisible();
    await expect(booking.timeOption("10:15")).toBeVisible(); // refreshed list loaded…
    await expect(booking.timeOption("11:00")).toHaveCount(0); // …without the taken slot
    expect(await appointmentsAt(barber.id, startsAt)).toHaveLength(1);
  });

  test("PWA-006 sin conexión no se puede confirmar la cita", async ({ page, context, createBarber, settings }) => {
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    await booking.chooseDateTime(sunday, "09:30");
    await booking.fillDetails({ name: "Cliente Offline", phone: uniquePhone() });

    await context.setOffline(true);
    await expect(page.getByRole("status").filter({ hasText: "Sin conexión" })).toBeVisible();
    await expect(booking.confirmButton).toBeDisabled();
    expect(await appointmentsAt(barber.id, zonedToInstant(sunday, "09:30", settings.time_zone))).toHaveLength(0);

    await context.setOffline(false);
    await expect(booking.confirmButton).toBeEnabled();
    // Data typed while offline is preserved.
    await expect(page.getByLabel("Nombre")).toHaveValue("Cliente Offline");
  });

  test("UX-004 los pasos de fecha y datos no tienen violaciones WCAG detectables", async ({ page, createBarber, settings }, testInfo) => {
    test.skip(!["mobile-360", "desktop-1440"].includes(testInfo.project.name), "solo en 360 y 1440");
    const barber = await createBarber({ opens: "09:00", closes: "12:00" });
    const [sunday] = upcomingSundays(settings.time_zone, settings.max_advance_days);
    const booking = new BookingPage(page);
    const axe = async () => {
      await waitForAnimations(page);
      return (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
      );
    };

    await booking.open();
    await booking.chooseService(SERVICE);
    await booking.chooseBarber(barber.name);
    await booking.dateOption(sunday).check();
    await expect(booking.timeOption("09:00")).toBeVisible();
    expect(await axe()).toEqual([]);

    await booking.timeOption("09:00").check();
    await booking.continueButton.click();
    await expect(booking.stepHeading("Tus datos")).toBeVisible();
    expect(await axe()).toEqual([]);
  });
});
