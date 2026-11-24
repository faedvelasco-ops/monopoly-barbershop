import { signOut } from "../actions";

export function AccessDenied({ email }: { email: string }) {
  return (
    <section aria-labelledby="sin-acceso" className="mx-auto max-w-md py-16 text-center">
      <h1 id="sin-acceso" className="font-display text-3xl tracking-tight">
        Sin acceso al panel
      </h1>
      <p className="mt-4 text-muted">
        La cuenta {email} no tiene permisos de administración. Si crees que es un error, contacta con el responsable.
      </p>
      <form action={signOut} className="mt-8">
        <button type="submit" className="min-h-12 rounded-full border border-line px-6 text-sm font-medium hover:border-accent">
          Cerrar sesión
        </button>
      </form>
    </section>
  );
}
