import type { Metadata } from "next";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { LoginForm } from "@/features/admin/components/login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main id="contenido" tabIndex={-1} className="flex flex-1 items-center justify-center px-4 py-16 outline-none">
      <div className="w-full max-w-sm">
        <p className="mb-4 text-xs font-medium tracking-[0.3em] text-accent uppercase">{siteConfig.name}</p>
        <h1 className="mb-8 font-display text-4xl tracking-tight">Panel de citas</h1>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  return <LoginForm next={next} />;
}
