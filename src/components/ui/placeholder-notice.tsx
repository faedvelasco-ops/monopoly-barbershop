import { cn } from "@/lib/cn";

/** Visible marker for fictitious content awaiting client data. */
export function PlaceholderNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-dashed border-line px-3 py-1.5 text-xs text-subtle",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
      {children}
    </p>
  );
}
