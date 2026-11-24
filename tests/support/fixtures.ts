import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { query } from "./db";
import { getBookingSettings } from "./seed";

export interface TestBarber {
  id: string;
  slug: string;
  name: string;
}

export type TestFixtures = {
  /** Creates barbers owned by this test (Sunday-only hours) and deletes everything they touched afterwards. */
  createBarber: (options?: { opens?: string; closes?: string }) => Promise<TestBarber>;
  settings: Awaited<ReturnType<typeof getBookingSettings>>;
};

export const test = base.extend<TestFixtures>({
  settings: async ({}, use) => {
    await use(await getBookingSettings());
  },

  createBarber: async ({}, use) => {
    const created: string[] = [];

    await use(async ({ opens = "08:00", closes = "22:00" } = {}) => {
      const slug = `e2e-${randomUUID().slice(0, 8)}`;
      const [row] = await query<{ id: string }>(
        `insert into barbers (slug, display_name, role_title, active, sort_order)
         values ($1, $2, 'Barbero de prueba', true, 1000) returning id`,
        [slug, `Prueba ${slug}`],
      );
      await query("insert into opening_hours (barber_id, weekday, opens_at, closes_at) values ($1, 0, $2, $3)", [
        row.id,
        opens,
        closes,
      ]);
      created.push(row.id);
      return { id: row.id, slug, name: `Prueba ${slug}` };
    });

    if (created.length > 0) {
      // Deactivate first so a parallel "any barber" booking can't land on it mid-cleanup.
      await query("update barbers set active = false where id = any($1)", [created]);
      const customers = await query<{ customer_id: string }>(
        "delete from appointments where barber_id = any($1) returning customer_id",
        [created],
      );
      await query(
        "delete from customers c where c.id = any($1) and not exists (select 1 from appointments a where a.customer_id = c.id)",
        [customers.map((c) => c.customer_id)],
      );
      await query("delete from barbers where id = any($1)", [created]);
    }
  },
});

export { expect } from "@playwright/test";
