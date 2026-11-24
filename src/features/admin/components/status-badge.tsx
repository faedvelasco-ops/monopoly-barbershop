import { cn } from "@/lib/cn";
import { STATUS_LABEL, type AppointmentStatus } from "../status";

const STYLE: Record<AppointmentStatus, string> = {
  pending: "border-accent/60 text-accent",
  confirmed: "border-emerald-400/50 text-emerald-300",
  completed: "border-line text-muted",
  cancelled: "border-red-400/50 text-red-300 line-through decoration-1",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", STYLE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}
