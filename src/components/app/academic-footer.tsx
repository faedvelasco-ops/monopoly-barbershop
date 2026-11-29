import Image from "next/image";
import { PlaceholderNotice } from "@/components/ui/placeholder-notice";
import { academicConfig } from "@/config/academic";
import { cn } from "@/lib/cn";

const fields = [
  { label: "Alumno", value: academicConfig.student },
  { label: "Materia", value: academicConfig.subject },
  { label: "Profesor", value: academicConfig.professor },
  { label: "Calendario", value: academicConfig.calendar },
] as const;

/** Credits required by the school assignment. Rendered only when academicConfig.enabled. */
export function AcademicFooter({ className }: { className?: string }) {
  const { logo } = academicConfig;

  return (
    <footer className={cn("border-t border-line/50 py-8", className)}>
      {/* Same container as PageShell so it lines up with the page content. */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:gap-8 sm:px-6">
        {logo ? (
          // Light plate: the official logo is navy/black and would vanish on the dark theme.
          <span className="flex shrink-0 self-start rounded-xl bg-white p-2.5 sm:self-center">
            <Image src={logo.src} width={logo.width} height={logo.height} alt="Logo de CUCEI" className="h-20 w-auto" />
          </span>
        ) : (
          <span
            role="img"
            aria-label="Logo de CUCEI (pendiente)"
            className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed border-line text-xs text-subtle"
          >
            CUCEI
          </span>
        )}

        <div className="min-w-0">
          <p className="text-xs tracking-wide text-subtle uppercase">Proyecto académico · CUCEI</p>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
            {fields.map(({ label, value }) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
          {academicConfig.isPlaceholder && (
            <PlaceholderNotice className="mt-3">Datos académicos de ejemplo</PlaceholderNotice>
          )}
        </div>
      </div>
    </footer>
  );
}
