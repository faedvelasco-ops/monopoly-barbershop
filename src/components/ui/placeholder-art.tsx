import { cn } from "@/lib/cn";

type PlaceholderArtProps = {
  /** What the real photo will show; announced to screen readers. */
  subject: string;
  monogram?: string;
  className?: string;
};

/**
 * Stand-in for client photos that have not been supplied yet
 * (OPEN_QUESTIONS #20). Clearly labelled so it is never mistaken for content.
 */
export function PlaceholderArt({ subject, monogram, className }: PlaceholderArtProps) {
  return (
    <div
      role="img"
      aria-label={`Imagen provisional: ${subject}`}
      className={cn(
        "relative isolate flex items-center justify-center overflow-hidden rounded-(--radius-card) border border-line/60 bg-surface",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(135deg,transparent_0_22px,rgb(212_176_122/0.05)_22px_23px)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_20%,rgb(212_176_122/0.12),transparent_60%)]"
      />
      {monogram && (
        <span aria-hidden="true" className="font-display text-4xl text-accent/80 sm:text-6xl">
          {monogram}
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-canvas/70 px-2.5 py-1 text-[0.6rem] tracking-widest text-subtle uppercase sm:bottom-3 sm:left-3"
      >
        Provisional
      </span>
    </div>
  );
}
