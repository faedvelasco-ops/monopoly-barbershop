import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { bookingCta, mainNav, siteConfig } from "@/config/site";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60">
      {/* Blur lives on its own layer: backdrop-filter on <header> would become the
          containing block of the fixed mobile menu panel and clip it to 64px. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-canvas/80 backdrop-blur-md" />
      <Container className="flex h-16 items-center justify-between gap-6 lg:h-20">
        <Link
          href="/"
          className="font-display text-xl tracking-tight text-fg lg:text-2xl"
          aria-label={`${siteConfig.name} — inicio`}
        >
          {siteConfig.name}
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-8">
            {mainNav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ButtonLink href={bookingCta.href} className="hidden md:inline-flex">
            {bookingCta.label}
          </ButtonLink>
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
