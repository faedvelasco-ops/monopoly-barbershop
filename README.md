# Barbería: web y reservas

Web premium, responsive e instalable (PWA) con reservas en línea y panel de administración. La documentación del producto está en [`docs/`](docs/README.md) y las decisiones en [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Requisitos

- Node.js 22 o superior (desarrollado con Node 24)
- pnpm 10
- Docker y Supabase CLI (a partir del Sprint 2)

## Comandos

```bash
pnpm install
pnpm exec playwright install chromium   # solo la primera vez

pnpm dev            # servidor de desarrollo en http://localhost:3000
pnpm check          # lint + typecheck + unit tests
pnpm test:smoke     # E2E @smoke (levanta pnpm dev si no hay un servidor activo)
pnpm test:e2e       # suite E2E completa
pnpm test:e2e:ui    # modo interactivo de Playwright
pnpm icons          # regenera los iconos PWA (tras cambiar el logo)
```

Variables útiles para Playwright:
- `PORT=3100`: usa otro puerto si el 3000 está ocupado.
- `BASE_URL=https://staging…`: ejecuta las pruebas contra un entorno ya desplegado, sin levantar servidor.
- `CI=1`: usa un build de producción (`pnpm start`) y activa los reintentos. Requiere haber ejecutado `pnpm build` antes.

## Estructura

```
src/app/          rutas (App Router)
src/components/   ui/ (design system) · layout/
src/config/       datos del negocio (placeholders marcados)
src/features/     availability (motor de horarios) · catalog (datos y formato) · marketing (UI pública)
src/lib/          utilidades compartidas
scripts/          utilidades de desarrollo (iconos)
tests/e2e/        specs E2E por funcionalidad (tags @smoke, @booking…)
tests/pages/      page objects (solo donde aportan claridad)
tests/support/    helpers de aserción
docs/             documentación del producto y decisiones
```
