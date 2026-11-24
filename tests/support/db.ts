import { Pool } from "pg";

let pool: Pool | undefined;

/** Direct Postgres access for fixtures and DB-level assertions. Never used by the app. */
export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. Run `pnpm db:env` with Supabase running.");
    pool = new Pool({ connectionString, max: 4 });
  }
  return pool;
}

export async function query<T extends Record<string, unknown>>(sql: string, params: unknown[] = []) {
  return (await getPool().query<T>(sql, params)).rows;
}

export async function closePool() {
  await pool?.end();
  pool = undefined;
}
