"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "../actions";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, undefined);
  const error = state?.error ?? notice;

  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      {error && (
        <p role="alert" id="login-error" className="rounded-2xl border border-red-400/60 bg-surface px-4 py-3 text-sm text-fg">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="mb-2 block text-sm text-muted">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-describedby={error ? "login-error" : undefined}
          className="min-h-12 w-full rounded-2xl border border-line bg-surface px-4 text-base text-fg outline-none focus-visible:border-accent"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm text-muted">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="min-h-12 w-full rounded-2xl border border-line bg-surface px-4 text-base text-fg outline-none focus-visible:border-accent"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
