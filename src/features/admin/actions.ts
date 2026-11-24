"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/session-client";
import { AdminAuthError, requireAdmin } from "./auth";
import { safeAdminNext } from "./safe-next";

export type FormState = { error?: string; ok?: string } | undefined;

const loginSchema = z.object({
  email: z.email("Escribe un correo válido"),
  password: z.string().min(1, "Escribe tu contraseña"),
  next: z.string().optional(),
});

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = await createSessionClient();
  const { error } = await db.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) {
    // Anything other than bad credentials is an operational problem (config, outage): log it for us.
    if (error.code !== "invalid_credentials") console.error("[admin] sign-in failed", error.status, error.code);
    // Same message for unknown email and wrong password (TC-016): don't reveal which accounts exist.
    return { error: "Correo o contraseña incorrectos." };
  }

  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) {
    await db.auth.signOut({ scope: "local" });
    return { error: "Esta cuenta no tiene acceso al panel." };
  }

  redirect(safeAdminNext(parsed.data.next));
}

export async function signOut() {
  const db = await createSessionClient();
  // "local": only this device. The default ("global") would also log the admin out everywhere else.
  await db.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

const statusSchema = z.object({
  appointmentId: z.uuid(),
  status: z.enum(["confirmed", "completed", "cancelled"]),
});

export async function setAppointmentStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Solicitud inválida." };

  try {
    const { db } = await requireAdmin();
    const { error } = await db.rpc("admin_set_appointment_status", {
      p_appointment_id: parsed.data.appointmentId,
      p_status: parsed.data.status,
    });
    if (error) {
      if (error.message === "invalid_transition") return { error: "Esa cita ya cambió de estado. Recarga la página." };
      if (error.message === "too_early") return { error: "Solo se puede completar una cita que ya empezó." };
      if (error.message === "not_found") return { error: "La cita no existe." };
      if (error.code === "42501") return { error: "No tienes permiso para hacer esto." };
      throw new Error(error.message);
    }
  } catch (error) {
    if (error instanceof AdminAuthError) return { error: "Tu sesión no tiene acceso al panel." };
    throw error;
  }

  revalidatePath("/admin", "layout");
  return { ok: "Estado actualizado." };
}
