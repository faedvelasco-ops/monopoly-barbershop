"use client";

import { useState } from "react";
import { siteConfig } from "@/config/site";
import { normalizePhone } from "@/features/booking/phone";
import { customerSchema } from "@/features/booking/schemas";
import { cn } from "@/lib/cn";
import { clearDeviceData, NOT_LOADED, saveDeviceProfile, useDeviceProfile, type DeviceProfile } from "../storage";

type Errors = Partial<Record<keyof DeviceProfile, string>>;

/**
 * Contact details remembered on this device to prefill bookings.
 * Same validation as the booking form; nothing is sent to the server here.
 */
export function ProfileForm() {
  const stored = useDeviceProfile();
  if (stored === NOT_LOADED) {
    return <div aria-hidden="true" className="h-72 animate-pulse rounded-(--radius-card) bg-surface" />;
  }
  // Mounted once the device has been read; not keyed on the stored value, so
  // saving doesn't remount the form (that would drop the confirmation notice).
  return <Form initial={stored} />;
}

function Form({ initial }: { initial: DeviceProfile | null }) {
  const [values, setValues] = useState<DeviceProfile>(initial ?? { name: "", phone: "", email: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = customerSchema.safeParse(values);
    const next: Errors = {};
    if (!parsed.success) for (const issue of parsed.error.issues) next[issue.path[0] as keyof Errors] ??= issue.message;
    if (!next.phone && !normalizePhone(values.phone, siteConfig.defaultCallingCode)) next.phone = "Teléfono inválido. Ejemplo: 55 1234 5678";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setNotice(null);
      return;
    }
    saveDeviceProfile({ name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() });
    setNotice("Datos guardados en este dispositivo. Los usaremos para rellenar tus reservas.");
  }

  function clear() {
    clearDeviceData();
    setValues({ name: "", phone: "", email: "" });
    setErrors({});
    setConfirmingClear(false);
    setNotice("Se borraron tus datos y tus citas de este dispositivo.");
  }

  return (
    <div className="grid gap-8">
      <form noValidate onSubmit={save} className="grid gap-5">
        <Field id="perfil-nombre" label="Nombre" autoComplete="name" value={values.name} error={errors.name} onChange={(name) => setValues((v) => ({ ...v, name }))} />
        <Field
          id="perfil-telefono"
          label="Teléfono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={values.phone}
          error={errors.phone}
          onChange={(phone) => setValues((v) => ({ ...v, phone }))}
        />
        <Field
          id="perfil-correo"
          label="Correo (opcional)"
          type="email"
          autoComplete="email"
          value={values.email}
          error={errors.email}
          onChange={(email) => setValues((v) => ({ ...v, email }))}
        />
        <button type="submit" className="min-h-12 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong active:scale-[0.98]">
          Guardar en este dispositivo
        </button>
        {notice && (
          <p role="status" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-fg">
            {notice}
          </p>
        )}
      </form>

      <div className="rounded-(--radius-card) border border-line/70 p-5">
        <h2 className="font-medium">Privacidad</h2>
        <p className="mt-2 text-sm text-muted">
          Tus datos y tus citas se guardan solo en este dispositivo. Puedes borrarlos cuando quieras.
        </p>
        {confirmingClear ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={clear} className="min-h-11 rounded-full border border-red-400/60 px-4 text-sm font-medium text-red-300 hover:bg-red-400/10">
              Sí, borrar mis datos
            </button>
            <button type="button" onClick={() => setConfirmingClear(false)} className="min-h-11 rounded-full px-4 text-sm text-muted hover:text-fg">
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="mt-4 min-h-11 rounded-full border border-line px-4 text-sm font-medium text-muted transition-colors hover:border-red-400/60 hover:text-red-300"
          >
            Borrar mis datos de este dispositivo
          </button>
        )}
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          "min-h-12 w-full rounded-2xl border bg-surface px-4 text-base text-fg outline-none transition-colors focus-visible:border-accent",
          error ? "border-red-400" : "border-line",
        )}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
