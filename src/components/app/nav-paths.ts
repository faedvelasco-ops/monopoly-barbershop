/**
 * Vercel serves the prerendered home page under its internal name "/index", so
 * usePathname() returns "/index" on the server and "/" in the browser. Without
 * this, the "Inicio" tab renders inactive on the server and active on the
 * client: a hydration mismatch (React #418) on every visit to the home page.
 */
function normalizePath(pathname: string) {
  return pathname === "/index" ? "/" : pathname;
}

export function isActive(pathname: string, href: string) {
  const path = normalizePath(pathname);
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}
