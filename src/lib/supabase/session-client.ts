import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client acting as the signed-in user (session in cookies). Every query runs
 * with that user's JWT, so RLS applies. Must be called inside a request scope
 * (behind <Suspense> with Cache Components).
 */
export async function createSessionClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // proxy.ts refreshes the session cookie on every /admin request.
        }
      },
    },
  });
}
