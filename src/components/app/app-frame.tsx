"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { academicConfig } from "@/config/academic";
import { cn } from "@/lib/cn";
import { AcademicFooter } from "./academic-footer";
import { AppNav } from "./app-nav";
import { Brand } from "./brand";

/**
 * App chrome for the public area.
 * The booking flow (/reservar) opens full screen, like a native modal flow:
 * no tab bar (its own Back/Continue bar sits at the bottom), and a close
 * button to leave it. Everywhere else: compact top bar on mobile, tab bar /
 * sidebar from AppNav, and bottom padding so content never hides under it.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inBookingFlow = pathname === "/reservar" || pathname.startsWith("/reservar/");

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-line/50 bg-canvas/90 pt-[env(safe-area-inset-top)] backdrop-blur-md",
          !inBookingFlow && "lg:hidden",
        )}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Brand className="text-lg" />
          {inBookingFlow && (
            <Link
              href="/"
              aria-label="Cerrar la reserva"
              className="flex size-11 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-accent hover:text-fg"
            >
              <CloseIcon width={20} height={20} />
            </Link>
          )}
        </div>
      </header>

      {!inBookingFlow && <AppNav />}

      {/* The footer sits outside <main> (contentinfo landmark) but inside the tab-bar padding. */}
      <div
        className={cn(
          "flex flex-1 flex-col",
          // Room for the tab bar (4rem + raised button) plus the device safe area.
          !inBookingFlow && "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-64",
        )}
      >
        <main id="contenido" tabIndex={-1} className={cn("flex flex-1 flex-col outline-none", !inBookingFlow && "lg:pb-12")}>
          {children}
        </main>
        {academicConfig.enabled && !inBookingFlow && <AcademicFooter />}
      </div>
    </>
  );
}
