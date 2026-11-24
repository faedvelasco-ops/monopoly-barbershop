import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Privileged client (bypasses RLS). Server-only: importing this module from a
 * Client Component fails the build. Use it only behind request validation.
 */
export function createAdminClient() {
  const secretKey = z
    .string({ error: "SUPABASE_SECRET_KEY is not set" })
    .min(1)
    .parse(process.env.SUPABASE_SECRET_KEY);

  return createClient<Database>(env.supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
