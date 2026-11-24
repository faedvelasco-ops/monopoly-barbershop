# Barbería: web y reservas

Web premium, responsive e instalable (PWA) con reservas en línea y panel de administración. La documentación del producto está en [`docs/`](docs/README.md) y las decisiones en [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Requisitos

- Node.js 22 o superior (desarrollado con Node 24)
- pnpm 10
- Docker y Supabase CLI (a partir del Sprint 2)

## Primera vez

```bash
pnpm install
pnpm exec playwright install chromium
pnpm db:start       # Supabase local en Docker (migraciones + seed)
pnpm db:env         # genera .env.local con las claves locales
```

La app, el build y las pruebas necesitan Supabase en marcha: las páginas del catálogo se prerenderizan leyendo la base de datos.

## Panel de administración

`/admin` (agenda diaria, detalle de cita, confirmar, completar y cancelar). No hay registro público; las cuentas se crean así:

```bash
pnpm admin:create --email persona@barberia.mx --name "Nombre"   # pide la contraseña (mín. 12)
```

## Comandos

```bash
pnpm dev            # servidor de desarrollo en http://localhost:3000
pnpm db:reset       # recrea la BD local (migraciones + seed)
pnpm db:types       # regenera src/lib/supabase/database.types.ts tras cambiar el esquema
pnpm check          # lint + typecheck + unit tests
pnpm test:smoke     # E2E @smoke (levanta pnpm dev si no hay un servidor activo)
pnpm test:e2e       # suite completa: API (proyecto "api") + E2E en 4 viewports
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
src/features/     availability (motor de horarios) · catalog (datos y formato) · marketing (UI pública) · booking (validación y servidor)
src/app/api/      availability (GET) · bookings (POST)
src/lib/          utilidades compartidas · supabase/ (clientes y tipos generados)
supabase/         config.toml · migrations/ · seed.sql (datos ficticios)
scripts/          utilidades de desarrollo (iconos, .env.local)
tests/api/        contratos HTTP, concurrencia, RLS e integridad de la BD
tests/e2e/        specs E2E por funcionalidad (tags @smoke, @booking…)
tests/pages/      page objects (solo donde aportan claridad)
tests/support/    fixtures (barberos de prueba con limpieza), builders, acceso a BD
docs/             documentación del producto y decisiones
```
