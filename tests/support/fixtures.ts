import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { Client } from "pg";
import { query } from "./db";
import { getBookingSettings } from "./seed";

export interface TestBarber {
  id: string;
  slug: string;
  name: string;
}

/**
 * Sunday time window reserved for "any barber" tests (DC-14).
 * "Any barber" considers every active barber, so a test booking with it could
 * land on a barber owned by a parallel test. Regular test barbers must close
 * at or before 22:00 (enforced below), and so must every other Sunday schedule,
 * including the business-wide hours the seed barbers use (checked below).
 * Inside this window the only candidates are the barbers of the single test
 * holding the window lock.
 */
export const ANY_BARBER_WINDOW = { opens: "22:00", closes: "23:59", bookAt: "22:30" } as const;
const REGULAR_LATEST_CLOSE = ANY_BARBER_WINDOW.opens;
const ANY_BARBER_LOCK = "e2e:any-barber-window";

export type TestFixtures = {
  /** Creates barbers owned by this test (Sunday-only hours, never inside ANY_BARBER_WINDOW) and deletes everything they touched afterwards. */
  createBarber: (options?: { opens?: string; closes?: string }) => Promise<TestBarber>;
  /**
   * Exclusive use of ANY_BARBER_WINDOW for the duration of the test, across
   * all workers (PostgreSQL session advisory lock). Barbers created through it
   * work only inside the window and are removed before the lock is released.
   */
  anyBarberWindow: { createBarber: () => Promise<TestBarber> };
  settings: Awaited<ReturnType<typeof getBookingSettings>>;
};

async function insertBarber(opens: string, closes: string): Promise<TestBarber> {
  const slug = `e2e-${randomUUID().slice(0, 8)}`;
  const [row] = await query<{ id: string }>(
    `insert into barbers (slug, display_name, role_title, active, sort_order)
     values ($1, $2, 'Barbero de prueba', true, 1000) returning id`,
    [slug, `Prueba ${slug}`],
  );
  await query("insert into opening_hours (barber_id, weekday, opens_at, closes_at) values ($1, 0, $2, $3)", [row.id, opens, closes]);
  return { id: row.id, slug, name: `Prueba ${slug}` };
}

async function removeBarbers(ids: string[]) {
  if (ids.length === 0) return;
  await query("update barbers set active = false where id = any($1)", [ids]);
  const customers = await query<{ customer_id: string }>("delete from appointments where barber_id = any($1) returning customer_id", [ids]);
  await query(
    "delete from customers c where c.id = any($1) and not exists (select 1 from appointments a where a.customer_id = c.id)",
    [customers.map((c) => c.customer_id)],
  );
  await query("delete from barbers where id = any($1)", [ids]);
}

export const test = base.extend<TestFixtures>({
  settings: async ({}, use) => {
    await use(await getBookingSettings());
  },

  createBarber: async ({}, use) => {
    const created: string[] = [];

    await use(async ({ opens = "08:00", closes = "22:00" } = {}) => {
      if (closes > REGULAR_LATEST_CLOSE || opens >= REGULAR_LATEST_CLOSE) {
        throw new Error(
          `createBarber: ${opens}–${closes} overlaps the window reserved for "any barber" tests (from ${REGULAR_LATEST_CLOSE}); use the anyBarberWindow fixture instead.`,
        );
      }
      const barber = await insertBarber(opens, closes);
      created.push(barber.id);
      return barber;
    });

    await removeBarbers(created);
  },

  anyBarberWindow: async ({}, use) => {
    const lock = new Client({ connectionString: process.env.DATABASE_URL, application_name: "e2e-any-barber-window" });
    await lock.connect();
    // Session lock: released explicitly below, or by PostgreSQL if the worker dies.
    await lock.query("select pg_advisory_lock(hashtextextended($1, 0))", [ANY_BARBER_LOCK]);
    const created: string[] = [];
    try {
      // Holding the lock, no window barber exists: any Sunday row past 22:00 would
      // let "any barber" pick someone else's barber (flaky, not a product bug).
      const intruders = await query<{ barber_id: string | null; closes_at: string }>(
        "select barber_id, closes_at::text from opening_hours where weekday = 0 and closes_at > $1",
        [ANY_BARBER_WINDOW.opens],
      );
      if (intruders.length > 0) {
        throw new Error(
          `anyBarberWindow: Sunday hours overlap the reserved window (${ANY_BARBER_WINDOW.opens}–${ANY_BARBER_WINDOW.closes}): ${JSON.stringify(intruders)}. Business-wide hours must close by ${ANY_BARBER_WINDOW.opens} on Sunday.`,
        );
      }
      await use({
        createBarber: async () => {
          const barber = await insertBarber(ANY_BARBER_WINDOW.opens, ANY_BARBER_WINDOW.closes);
          created.push(barber.id);
          return barber;
        },
      });
    } finally {
      // Clean up while still holding the window, so the next holder starts empty.
      await removeBarbers(created);
      await lock.query("select pg_advisory_unlock(hashtextextended($1, 0))", [ANY_BARBER_LOCK]);
      await lock.end();
    }
  },
});

export { expect } from "@playwright/test";
