// Creates (or updates) an admin account. There is no public sign-up.
//   pnpm admin:create --email ana@barberia.mx --name "Ana López"
// The password is read from ADMIN_PASSWORD or prompted, never passed as an
// argument (it would end up in shell history).
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

try {
  process.loadEnvFile(".env.local");
} catch {
  // rely on the environment
}

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string", default: "" } } });
if (!values.email) {
  console.error('Uso: pnpm admin:create --email <correo> [--name "Nombre"]');
  process.exit(1);
}

let password = process.env.ADMIN_PASSWORD;
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question("Contraseña (mín. 12 caracteres): ");
  rl.close();
}
if (!password || password.length < 12) {
  console.error("La contraseña debe tener al menos 12 caracteres.");
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const userId = await upsertUser(values.email, password);
const { error } = await db
  .from("profiles")
  .upsert({ id: userId, full_name: values.name, role: "admin", active: true });
if (error) throw error;
console.log(`✓ Administrador listo: ${values.email}`);

async function upsertUser(email, pwd) {
  const created = await db.auth.admin.createUser({ email, password: pwd, email_confirm: true });
  if (!created.error) return created.data.user.id;
  if (created.error.code !== "email_exists") throw created.error;

  // Existing account: find it and reset the password.
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (user) {
      const updated = await db.auth.admin.updateUserById(user.id, { password: pwd });
      if (updated.error) throw updated.error;
      return user.id;
    }
    if (data.users.length < 200) throw new Error(`No se encontró el usuario ${email}`);
  }
}
