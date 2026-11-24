import { cn } from "@/lib/cn";

export const STEPS = [
  { id: "service", label: "Servicio" },
  { id: "barber", label: "Barbero" },
  { id: "datetime", label: "Fecha y hora" },
  { id: "details", label: "Tus datos" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

export function BookingProgress({ current }: { current: StepId }) {
  const index = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Progreso de la reserva" className="mb-8">
      <p className="mb-3 text-xs tracking-[0.2em] text-subtle uppercase">
        Paso {index + 1} de {STEPS.length}
      </p>
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((step, i) => (
          <li key={step.id} aria-current={i === index ? "step" : undefined}>
            <span
              aria-hidden="true"
              className={cn("block h-1 rounded-full transition-colors duration-500", i <= index ? "bg-accent" : "bg-line")}
            />
            <span className={cn("mt-2 hidden text-xs sm:block", i === index ? "text-fg" : "text-subtle")}>{step.label}</span>
            <span className="sr-only">
              {step.label}
              {i < index ? " (completado)" : ""}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
