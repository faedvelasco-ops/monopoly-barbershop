import { cn } from "@/lib/cn";

type SectionHeadingProps = {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
  className?: string;
};

export function SectionHeading({ id, eyebrow, title, description, as: Tag = "h2", className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow && (
        <p className="mb-4 text-xs font-medium tracking-[0.3em] text-accent uppercase">{eyebrow}</p>
      )}
      <Tag
        id={id}
        className={cn(
          "font-display tracking-tight text-balance",
          Tag === "h1" ? "text-4xl sm:text-5xl lg:text-6xl" : "text-3xl sm:text-4xl lg:text-5xl",
        )}
      >
        {title}
      </Tag>
      {description && <p className="mt-4 text-base text-muted text-pretty sm:text-lg">{description}</p>}
    </div>
  );
}
