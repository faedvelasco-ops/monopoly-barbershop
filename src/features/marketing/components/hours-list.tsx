import type { OpeningWindow } from "@/features/availability/types";
import { summarizeHours } from "@/features/catalog/format";
import { cn } from "@/lib/cn";

export function HoursList({ windows, className }: { windows: readonly OpeningWindow[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line/60", className)}>
      {summarizeHours(windows).map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-6 py-3">
          <dt className="text-muted">{row.label}</dt>
          <dd className={cn("tabular-nums", row.closed ? "text-subtle" : "text-fg")}>{row.hours}</dd>
        </div>
      ))}
    </dl>
  );
}
