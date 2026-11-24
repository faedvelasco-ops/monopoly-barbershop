import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";

type ComingSoonProps = { title: string; description: string };

/** Temporary page body for routes scheduled in later sprints. */
export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <Container className="flex flex-1 flex-col justify-center py-24">
      <p className="mb-4 text-xs font-medium tracking-[0.3em] text-accent uppercase">Próximamente</p>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-xl text-muted">{description}</p>
      <ButtonLink href="/" variant="secondary" className="mt-10 self-start">
        Volver al inicio
      </ButtonLink>
    </Container>
  );
}
