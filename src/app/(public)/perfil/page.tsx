import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageShell } from "@/components/app/page-shell";
import { ChevronRightIcon } from "@/components/icons";
import { ProfileForm } from "@/features/device/components/profile-form";

export const metadata: Metadata = {
  title: "Perfil",
  description: "Tus datos de contacto para reservar más rápido.",
};

const links = [
  { href: "/barberos", label: "Barberos" },
  { href: "/contacto", label: "Contacto, horario y ubicación" },
  { href: "/admin/login", label: "Acceso para el personal" },
];

export default function ProfilePage() {
  return (
    <PageShell>
      <PageHeader title="Perfil" subtitle="Guarda tus datos para reservar más rápido." />
      <ProfileForm />
      <nav aria-label="Más opciones" className="mt-10">
        <ul className="divide-y divide-line/60 overflow-hidden rounded-(--radius-card) border border-line/60 bg-surface">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex min-h-14 items-center justify-between px-5 transition-colors hover:bg-surface-raised">
                {link.label}
                <ChevronRightIcon width={18} height={18} className="text-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </PageShell>
  );
}
