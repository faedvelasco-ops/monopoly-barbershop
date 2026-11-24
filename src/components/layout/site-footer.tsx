import { Container } from "@/components/ui/container";
import { mainNav, siteConfig } from "@/config/site";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line/60 py-12 text-sm text-subtle">
      <Container className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-lg text-fg">{siteConfig.name}</p>
        <nav aria-label="Pie de página">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>Contenido provisional · datos del negocio pendientes</p>
      </Container>
    </footer>
  );
}
