import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Content column for app screens: comfortable on a phone, centred on wide screens. */
export function PageShell({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div className={cn("app-page mx-auto w-full px-4 pt-6 sm:px-6 lg:pt-12", wide ? "max-w-5xl" : "max-w-3xl", className)}>
      {children}
    </div>
  );
}

/** Screen title (h1) with an optional one-line subtitle — no landing-page hero. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      {children}
    </div>
  );
}
