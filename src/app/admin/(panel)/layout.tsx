import Link from "next/link";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { signOut } from "@/features/admin/actions";

/** Static shell: no session read here, so it prerenders; pages check access behind <Suspense>. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line/60 bg-surface/60">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link href="/admin" className="font-display text-lg tracking-tight">
            {siteConfig.shortName} <span className="text-subtle">· Panel</span>
          </Link>
          <nav aria-label="Panel" className="flex items-center gap-1 text-sm sm:gap-4">
            <Link href="/admin" className="rounded-full px-3 py-2 text-muted hover:text-fg">
              Agenda
            </Link>
            <Link href="/" className="hidden rounded-full px-3 py-2 text-muted hover:text-fg sm:inline">
              Ver sitio
            </Link>
            <form action={signOut}>
              <button type="submit" className="min-h-10 rounded-full border border-line px-4 text-muted hover:border-accent hover:text-fg">
                Salir
              </button>
            </form>
          </nav>
        </Container>
      </header>
      <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col pb-16 outline-none">
        {children}
      </main>
    </>
  );
}
