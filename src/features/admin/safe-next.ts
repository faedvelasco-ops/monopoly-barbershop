/**
 * Post-login destination. Only same-origin admin paths are allowed so a
 * crafted `?next=` can't send the user to another site (open redirect).
 */
export function safeAdminNext(next: string | undefined | null): string {
  if (!next) return "/admin";
  const ok =
    /^\/admin(?:$|[/?])/.test(next) && // /admin, /admin/…, /admin?…
    !next.includes("//") &&
    !next.includes("\\") &&
    !/[\u0000-\u001f]/.test(next);
  return ok ? next : "/admin";
}
