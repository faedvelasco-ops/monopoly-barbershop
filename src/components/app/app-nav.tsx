"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { CalendarIcon, HomeIcon, PlusIcon, ScissorsIcon, UserIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { Brand } from "./brand";

type Item = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; primary?: boolean };

/** The five app destinations, in tab order. "Reservar" is the central action. */
export const APP_NAV: readonly Item[] = [
  { href: "/", label: "Inicio", icon: HomeIcon },
  { href: "/mis-citas", label: "Mis citas", icon: CalendarIcon },
  { href: "/reservar", label: "Reservar", icon: PlusIcon, primary: true },
  { href: "/servicios", label: "Servicios", icon: ScissorsIcon },
  { href: "/perfil", label: "Perfil", icon: UserIcon },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * One navigation landmark for every size:
 *  · < lg: fixed bottom tab bar with an elevated circular "Reservar" button,
 *    padded for the device safe area.
 *  · ≥ lg: fixed left sidebar with the same five destinations.
 */
export function AppNav() {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-canvas/95 backdrop-blur-md",
        "pb-[env(safe-area-inset-bottom)]",
        "lg:inset-y-0 lg:right-auto lg:left-0 lg:w-64 lg:border-t-0 lg:border-r lg:pb-0",
      )}
    >
      <Brand className="hidden px-6 pt-8 pb-10 text-xl leading-tight lg:flex" logoClassName="size-12" />
      <nav aria-label="Principal">
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-end px-2 lg:mx-0 lg:flex lg:h-auto lg:max-w-none lg:flex-col lg:items-stretch lg:gap-1 lg:px-3">
          {APP_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            if (item.primary) {
              return (
                <li key={item.href} className="flex justify-center lg:order-first lg:mb-4">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex flex-col items-center gap-1 pb-2 text-[0.7rem] font-medium text-accent outline-none",
                      "lg:w-full lg:flex-row lg:justify-center lg:gap-2 lg:rounded-full lg:bg-accent lg:px-4 lg:py-3 lg:pb-3 lg:text-sm lg:text-on-accent lg:hover:bg-accent-strong",
                      "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                    )}
                  >
                    <span
                      className={cn(
                        "-mt-7 flex size-14 items-center justify-center rounded-full bg-accent text-on-accent",
                        "shadow-[0_8px_24px_-6px_rgb(212_176_122/0.55)] ring-4 ring-canvas",
                        "transition-transform duration-200 ease-premium group-active:scale-95",
                        "lg:mt-0 lg:size-auto lg:bg-transparent lg:shadow-none lg:ring-0",
                      )}
                    >
                      <Icon width={26} height={26} strokeWidth={2.25} className="lg:size-5" />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            }
            return (
              <li key={item.href} className="flex justify-center lg:block">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl pb-1.5 text-[0.7rem] font-medium",
                    "transition-colors duration-200 active:scale-95",
                    "lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3 lg:pb-3 lg:text-sm",
                    active ? "text-accent lg:bg-surface" : "text-muted hover:text-fg",
                  )}
                >
                  <Icon width={22} height={22} />
                  <span>{item.label}</span>
                  {active && (
                    <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-accent lg:hidden" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
