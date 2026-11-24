import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/session-client";

export interface Admin {
  id: string;
  email: string;
  name: string;
}

export type AdminAccess =
  | { status: "ok"; admin: Admin; db: Awaited<ReturnType<typeof createSessionClient>> }
  | { status: "forbidden"; email: string };

/**
 * Data access layer entry point for the admin panel. Redirects to the login
 * page without a valid session; returns "forbidden" for signed-in users who
 * are not active admins. Deduplicated per request.
 */
export const getAdminAccess = cache(async (): Promise<AdminAccess> => {
  // Admin data is per request by nature. Without this, a prerender that already
  // has cookies still rejects Date.now() (used by "today" and by token-expiry checks).
  await connection();
  const db = await createSessionClient();
  // getUser() asks the auth server, so a revoked session is rejected.
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) return { status: "forbidden", email: user.email ?? "" };

  const { data: profile } = await db.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  return {
    status: "ok",
    admin: { id: user.id, email: user.email ?? "", name: profile?.full_name || user.email || "Admin" },
    db,
  };
});

/** For Server Actions: throws instead of rendering. */
export async function requireAdmin() {
  const access = await getAdminAccess();
  if (access.status !== "ok") throw new AdminAuthError();
  return access;
}

export class AdminAuthError extends Error {
  constructor() {
    super("forbidden");
    this.name = "AdminAuthError";
  }
}
