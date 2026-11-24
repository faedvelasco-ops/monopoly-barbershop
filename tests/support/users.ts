import { createClient } from "@supabase/supabase-js";
import { query } from "./db";

/** Local/CI-only test accounts. Never run these tests against production. */
export const TEST_PASSWORD = "e2e-local-password-123";
export const ADMIN_USER = { email: "e2e-admin@barberia.test", password: TEST_PASSWORD };
export const STAFF_USER = { email: "e2e-staff@barberia.test", password: TEST_PASSWORD }; // signed in, NOT admin
export const ADMIN_STORAGE_STATE = "tests/.auth/admin.json";

function adminApi() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function ensureUser(user: { email: string; password: string }, { admin }: { admin: boolean }) {
  const api = adminApi();
  const [existing] = await query<{ id: string }>("select id from auth.users where email = $1", [user.email]);
  let id = existing?.id;
  if (id) {
    const { error } = await api.auth.admin.updateUserById(id, { password: user.password });
    if (error) throw error;
  } else {
    const { data, error } = await api.auth.admin.createUser({ email: user.email, password: user.password, email_confirm: true });
    if (error) throw error;
    id = data.user.id;
  }

  if (admin) {
    await query(
      `insert into profiles (id, full_name, role, active) values ($1, 'Admin E2E', 'admin', true)
       on conflict (id) do update set role = 'admin', active = true`,
      [id],
    );
  } else {
    await query("delete from profiles where id = $1", [id]);
  }
  return id;
}

/** Access token for calling Supabase REST directly as that user. */
export async function signInForToken(user: { email: string; password: string }) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword(user);
  if (error) throw error;
  return data.session.access_token;
}
