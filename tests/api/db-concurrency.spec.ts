import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { randomSundayStart, uniquePhone } from "../support/builders";
import { query } from "../support/db";
import { expect, test } from "../support/fixtures";
import { getSeedService } from "../support/seed";

/**
 * DC-08 · Transactional integrity of public.create_booking under real races.
 * DC-13 · Since migration 20261126000000 the losers queue on a per-barber
 * advisory lock (wait_event "advisory") instead of on each other's rows.
 *
 * These tests bypass the Next.js route (and its availability pre-check) and
 * call the function from several PostgreSQL sessions at once, as the server
 * does (role service_role). Each race is *proven*, not assumed: the winning
 * session keeps its transaction open until a monitor sees the other sessions
 * blocked on its uncommitted row in pg_stat_activity, and only then commits.
 */

type Outcome =
  | { ok: true; appointmentId: string; barberId: string; created: boolean }
  | { ok: false; message: string; code?: string };

interface Session {
  client: Client;
  tag: string;
}

async function openSession(tag: string): Promise<Session> {
  const client = new Client({ connectionString: process.env.DATABASE_URL, application_name: tag });
  await client.connect();
  return { client, tag };
}

/** Number of sessions with this tag prefix currently waiting on a lock. */
async function lockWaiters(monitor: Client, tagPrefix: string) {
  const { rows } = await monitor.query<{ n: string }>(
    `select count(*) as n from pg_stat_activity
      where datname = current_database() and application_name like $1 || '%'
        and wait_event_type = 'Lock' and state = 'active'`,
    [tagPrefix],
  );
  return Number(rows[0].n);
}

/** What the blocked sessions of this tag are waiting on, e.g. "advisory×7" or "transactionid×7". */
async function lockWaitEvents(monitor: Client, tagPrefix: string) {
  const { rows } = await monitor.query<{ wait_event: string; n: string }>(
    `select wait_event, count(*) as n from pg_stat_activity
      where datname = current_database() and application_name like $1 || '%'
        and wait_event_type = 'Lock' and state = 'active'
      group by wait_event order by wait_event`,
    [tagPrefix],
  );
  return rows.map((r) => `${r.wait_event}×${r.n}`).join(", ") || "ninguna";
}

async function waitForLockWaiters(monitor: Client, tagPrefix: string, expected: number, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  let seen = 0;
  while (Date.now() < deadline) {
    seen = await lockWaiters(monitor, tagPrefix);
    if (seen >= expected) return seen;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`expected ${expected} sessions blocked on a lock, saw ${seen}`);
}

type Pending = Promise<{ outcome: Outcome; finish: (commit: boolean) => Promise<void> }>;

/**
 * Lets the first *successful* session hold its transaction open until every
 * other session is either blocked on a lock or already finished, records how
 * many were blocked (proof of a real race), then commits the winner.
 * Sessions that fail early (e.g. a deadlock among losers) are kept as outcomes,
 * not mistaken for the winner.
 * Any other session that succeeds (an idempotent replay) commits right away,
 * as each PostgREST RPC does in production: holding it open would keep its
 * per-barber lock and block the rest (a harness artifact, not app behaviour).
 */
async function commitWinnerAfterContention(pending: Pending[], monitor: Client, tag: string) {
  const settled = new Map<number, Awaited<Pending>>();
  pending.forEach((p, i) =>
    p.then((r) => {
      settled.set(i, r);
      if (r.outcome.ok && !r.outcome.created) void r.finish(true);
    }),
  );

  let winner: Awaited<Pending> | undefined;
  const deadline = Date.now() + 15_000;
  while (!winner && Date.now() < deadline) {
    winner = [...settled.values()].find((r) => r.outcome.ok && r.outcome.created);
    if (!winner && settled.size === pending.length) break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  if (!winner) throw new Error(`no session created the appointment; outcomes: ${JSON.stringify([...settled.values()].map((r) => r.outcome))}`);

  let blockedBeforeCommit = 0;
  while (Date.now() < deadline) {
    blockedBeforeCommit = await lockWaiters(monitor, tag);
    if (blockedBeforeCommit + (settled.size - 1) >= pending.length - 1) break;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  const waitEvents = await lockWaitEvents(monitor, tag);
  await winner.finish(true);

  const results = await Promise.all(pending);
  return { results, outcomes: results.map((r) => r.outcome), blockedBeforeCommit, waitEvents };
}

/** Simple barrier: every session waits here until all have arrived. */
function barrier(parties: number) {
  let arrived = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  return async () => {
    arrived += 1;
    if (arrived === parties) release();
    await gate;
  };
}

type Call = { serviceId: string; barberIds: string[]; startsAt: Date; phone: string; key: string };

/**
 * BEGIN as service_role → barrier → create_booking. Resolves with the result
 * while the transaction is still OPEN; `finish(true)` commits, `finish(false)`
 * rolls back. Errors roll back automatically.
 */
async function bookInTransaction(session: Session, call: Call, wait: () => Promise<void>) {
  const { client } = session;
  await client.query("begin");
  await client.query("set local role service_role");
  await wait();
  try {
    const { rows } = await client.query(
      "select * from public.create_booking($1, $2, $3, $4, $5, $6, $7)",
      [call.serviceId, call.barberIds, call.startsAt.toISOString(), "Cliente Concurrencia", call.phone, "", call.key],
    );
    const row = rows[0];
    let finished: Promise<unknown> | undefined;
    return {
      outcome: { ok: true, appointmentId: row.appointment_id, barberId: row.barber_id, created: row.created } as Outcome,
      // Idempotent: the harness may commit a replay early and the test again at the end.
      finish: async (commit: boolean) => {
        finished ??= client.query(commit ? "commit" : "rollback");
        await finished;
      },
    };
  } catch (error) {
    await client.query("rollback");
    const e = error as { message: string; code?: string };
    return { outcome: { ok: false, message: e.message, code: e.code } as Outcome, finish: async () => {} };
  }
}

test.describe("DC-08 · concurrencia real en create_booking @booking @security", () => {
  let sessions: Session[] = [];
  let monitor: Client;

  test.beforeEach(async () => {
    monitor = new Client({ connectionString: process.env.DATABASE_URL, application_name: "dc08-monitor" });
    await monitor.connect();
  });

  test.afterEach(async () => {
    await Promise.all(sessions.map((s) => s.client.end().catch(() => {})));
    sessions = [];
    await monitor.end();
  });

  test("T-01 N sesiones al mismo barbero y hora: 1 creada, N−1 'slot_taken' tras esperar el bloqueo", async ({ createBarber, settings }) => {
    const N = 8;
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const tag = `t01-${randomUUID().slice(0, 8)}`;
    sessions = await Promise.all(Array.from({ length: N }, (_, i) => openSession(`${tag}-${i}`)));
    const wait = barrier(N);

    // All N fire together; the winner returns while the others block on its row.
    const pending = sessions.map((s) =>
      bookInTransaction(s, { serviceId: service.id, barberIds: [barber.id], startsAt, phone: uniquePhone(), key: randomUUID() }, wait),
    );
    const { outcomes, blockedBeforeCommit, waitEvents } = await commitWinnerAfterContention(pending, monitor, tag);
    const created = outcomes.filter((o) => o.ok && o.created);
    const rejected = outcomes.filter((o): o is Extract<Outcome, { ok: false }> => !o.ok);
    test.info().annotations.push(
      { type: "sesiones bloqueadas antes del commit", description: String(blockedBeforeCommit) },
      { type: "tipo de espera", description: waitEvents },
      { type: "rechazos", description: rejected.map((o) => `${o.code} ${o.message}`).join(" | ") },
    );

    expect(created).toHaveLength(1);
    expect(rejected).toHaveLength(N - 1);
    // Contract: every loser gets the controlled 'slot_taken' (→ 409), never another error (→ 500).
    expect(rejected.map((o) => `${o.code} ${o.message}`).sort()).toEqual(Array(N - 1).fill("P0001 slot_taken"));
    // Proof of a real race: other sessions were waiting on the winner's uncommitted row.
    expect(blockedBeforeCommit).toBeGreaterThan(0);

    const rows = await query("select id from appointments where barber_id = $1 and starts_at = $2", [barber.id, startsAt.toISOString()]);
    expect(rows).toHaveLength(1);
  });

  test("T-02 dos candidatos: si el primero se ocupa en paralelo, la reserva cae en el segundo", async ({ createBarber, settings }) => {
    const first = await createBarber();
    const second = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const tag = `t02-${randomUUID().slice(0, 8)}`;
    const [holder, contender] = (sessions = [await openSession(`${tag}-holder`), await openSession(`${tag}-contender`)]);

    // The holder takes `first` and keeps the transaction open.
    const held = await bookInTransaction(
      holder,
      { serviceId: service.id, barberIds: [first.id], startsAt, phone: uniquePhone(), key: randomUUID() },
      async () => {},
    );
    expect(held.outcome).toMatchObject({ ok: true, barberId: first.id, created: true });

    // The contender prefers `first`, then `second` ("any barber" order).
    const contending = bookInTransaction(
      contender,
      { serviceId: service.id, barberIds: [first.id, second.id], startsAt, phone: uniquePhone(), key: randomUUID() },
      async () => {},
    );
    expect(await waitForLockWaiters(monitor, tag, 1)).toBe(1); // blocked on `first`
    await held.finish(true);

    const result = await contending;
    // exclusion_violation on `first` was handled inside the function → fell back to `second`.
    expect(result.outcome).toMatchObject({ ok: true, barberId: second.id, created: true });
    await result.finish(true);

    const byBarber = await query<{ barber_id: string }>(
      "select barber_id from appointments where barber_id = any($1) and starts_at = $2",
      [[first.id, second.id], startsAt.toISOString()],
    );
    expect(byBarber.map((r) => r.barber_id).sort()).toEqual([first.id, second.id].sort());
  });

  test("T-04 reservas simultáneas a barberos distintos no se bloquean entre sí (DC-13 no serializa de más)", async ({ createBarber, settings }) => {
    const barberA = await createBarber();
    const barberB = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const tag = `t04-${randomUUID().slice(0, 8)}`;
    const [holder, other] = (sessions = [await openSession(`${tag}-holder`), await openSession(`${tag}-other`)]);

    // Holder books A and keeps its transaction (and A's lock) open.
    const held = await bookInTransaction(
      holder,
      { serviceId: service.id, barberIds: [barberA.id], startsAt, phone: uniquePhone(), key: randomUUID() },
      async () => {},
    );
    expect(held.outcome).toMatchObject({ ok: true, barberId: barberA.id, created: true });

    // Same slot, different barber: must complete while the holder is still open.
    const started = Date.now();
    const result = await bookInTransaction(
      other,
      { serviceId: service.id, barberIds: [barberB.id], startsAt, phone: uniquePhone(), key: randomUUID() },
      async () => {},
    );
    const elapsed = Date.now() - started;
    test.info().annotations.push({ type: "ms con el otro barbero bloqueado", description: String(elapsed) });
    expect(result.outcome).toMatchObject({ ok: true, barberId: barberB.id, created: true });
    expect(await lockWaiters(monitor, tag)).toBe(0);
    expect(elapsed).toBeLessThan(2_000);

    await result.finish(true);
    await held.finish(true);
  });

  test("T-03 misma clave de idempotencia en N sesiones: una sola cita y todas reciben esa misma cita", async ({ createBarber, settings }) => {
    const N = 5;
    const barber = await createBarber();
    const service = await getSeedService("corte-clasico");
    const { startsAt } = randomSundayStart(settings.time_zone, settings.max_advance_days);
    const key = randomUUID();
    const phone = uniquePhone(); // identical payload, as in a double submit
    const tag = `t03-${randomUUID().slice(0, 8)}`;
    sessions = await Promise.all(Array.from({ length: N }, (_, i) => openSession(`${tag}-${i}`)));
    const wait = barrier(N);

    const pending = sessions.map((s) => bookInTransaction(s, { serviceId: service.id, barberIds: [barber.id], startsAt, phone, key }, wait));
    const { results, outcomes, blockedBeforeCommit } = await commitWinnerAfterContention(pending, monitor, tag);
    test.info().annotations.push({ type: "sesiones bloqueadas antes del commit", description: String(blockedBeforeCommit) });
    expect(blockedBeforeCommit).toBeGreaterThan(0);
    for (const r of results) await r.finish(true);

    // Contract of create_booking: a duplicate replays the original, it is never a conflict.
    expect(outcomes.filter((o) => !o.ok)).toEqual([]);
    const ok = outcomes as Extract<Outcome, { ok: true }>[];
    expect(ok.filter((o) => o.created)).toHaveLength(1);
    expect(ok.filter((o) => !o.created)).toHaveLength(N - 1);
    expect(new Set(ok.map((o) => o.appointmentId)).size).toBe(1);

    const rows = await query("select id from appointments where idempotency_key = $1", [key]);
    expect(rows).toHaveLength(1);
  });
});
