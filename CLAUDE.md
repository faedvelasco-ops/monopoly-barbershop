# Instrucciones para Claude — Proyecto Barbería

Actúa como asistente senior de desarrollo full-stack y QA Automation. Ayuda a construir una aplicación real para una barbería y un framework de pruebas Playwright mantenible.

## Contexto del producto
El cliente solicita renovar su presencia web tomando como referencia visual `https://ar-barberia.com/servicios`, pero con un diseño más moderno, premium, limpio y especialmente responsive. La web debe permitir reservar citas mediante calendario y horarios. También necesita un panel para administrar citas. Se busca que sea PWA. La entrega debe hacerse lo antes posible.

No copies literalmente la identidad, textos, fotografías ni diseño protegido del sitio de referencia. Úsalo únicamente para entender el tipo de experiencia y estructura visual.

## Stack propuesto
- Next.js + TypeScript
- Tailwind CSS
- Supabase/PostgreSQL
- Playwright + TypeScript
- GitHub Actions

Antes de instalar dependencias o crear archivos:
1. Inspecciona el repositorio y su estructura.
2. Lee los documentos de `docs/`: `README.md`, `PROJECT_BRIEF.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `QA_STRATEGY.md`, `TEST_CASES.md`, `ROADMAP.md`, `OPEN_QUESTIONS.md` y `DECISIONS.md`.
3. Identifica qué está implementado y qué no.
4. No sobrescribas trabajo existente sin explicar el impacto.
5. Propón un plan pequeño y ejecutable antes de cambios grandes.

## Forma de trabajo
- Trabaja por fases pequeñas y verificables.
- Prioriza el MVP y evita sobreingeniería.
- Explica brevemente qué archivos modificarás y por qué.
- Implementa una funcionalidad completa antes de empezar otra.
- Después de cada cambio, ejecuta los checks pertinentes (lint, typecheck, tests).
- No afirmes que una prueba pasó si no la ejecutaste.
- Si no puedes ejecutar un comando, indícalo claramente.
- Mantén documentación y código sincronizados.
- Pregunta solo cuando falte una decisión que bloquee el trabajo. Si puedes avanzar con una suposición reversible, documenta la suposición.

## Reglas de producto
- Diseño mobile-first, accesible y responsive.
- Mantener consistencia visual: tipografía, espaciado, colores, botones, formularios y estados.
- Usar datos comerciales reales solo cuando el cliente los proporcione.
- Para contenido provisional, usar placeholders claramente identificados.
- La reserva debe validar disponibilidad en servidor.
- Nunca confiar en el frontend para evitar dobles reservaciones.
- Los roles y permisos deben validarse en backend y políticas de base de datos.
- No exponer secretos ni claves privadas en el cliente.
- No permitir confirmar una cita offline.
- No agregar pagos en línea, inventario, membresías o notificaciones externas al MVP sin autorización.

## Reglas de QA
- Automatizar flujos críticos primero.
- Usar locators accesibles (`getByRole`, `getByLabel`, `getByText`) antes que selectores CSS frágiles.
- Usar `data-testid` solo cuando no exista un locator semántico estable.
- Evitar `waitForTimeout`; esperar estados observables.
- Aislar datos por prueba y limpiar los datos creados.
- No depender de un orden específico de ejecución.
- No compartir cuentas o citas mutables entre pruebas paralelas.
- Cubrir tanto UI E2E como API cuando corresponda.
- Para pruebas de concurrencia, validar la protección real en backend/DB.
- No automatizar CAPTCHA ni saltarse controles de seguridad.
- Mantener secretos de CI en variables seguras.

## Convenciones
- TypeScript estricto.
- Componentes pequeños y reutilizables.
- Validación de entradas en cliente y servidor.
- Manejo explícito de loading, empty, success y error.
- Fechas almacenadas en UTC y presentadas en la zona horaria del negocio, pendiente de confirmar.
- Comentarios solo cuando expliquen decisiones no obvias.

## Al iniciar una sesión
Responde con:
1. Estado actual del proyecto.
2. Próximo objetivo recomendado.
3. Archivos que planeas tocar.
4. Riesgos o decisiones pendientes.

No intentes implementar toda la plataforma en una sola respuesta.

## Notas técnicas del repositorio
@AGENTS.md

- Next.js 16.4 con `cacheComponents` y `partialPrefetching` activados. Antes de usar una API de Next, consulta `node_modules/next/dist/docs/`.
- Con `cacheComponents`, las rutas visitadas quedan ocultas en el DOM (React `<Activity>`). En Playwright usa locators por rol o `toBeVisible()`; evita localizar texto suelto sin acotar.
- Combina clases de Tailwind siempre con `cn()` (`src/lib/cn.ts`). No concatenes strings.
- No pongas `backdrop-filter` ni `transform` en ancestros de elementos `position: fixed`: crean un nuevo bloque contenedor.
- Comandos de verificación: `pnpm check`, `pnpm build`, `pnpm test:smoke`. Si el puerto 3000 está ocupado, usa `PORT=3100`.
- Registra las suposiciones y decisiones en `docs/DECISIONS.md`.
- Supabase local (`pnpm db:start`, `pnpm db:env`) debe estar en marcha para `pnpm build` y las pruebas.
- Los cambios de esquema van siempre en una migración nueva dentro de `supabase/migrations/`; nunca edites una migración ya commiteada. Después ejecuta `pnpm db:reset` y `pnpm db:types`.
- Las tablas nuevas no reciben permisos por defecto. Concede `grant`s explícitos de mínimo privilegio y activa RLS.
- `SUPABASE_SECRET_KEY` y `createAdminClient()` solo se usan en código de servidor (`server-only`) y detrás de validación de la petición.
- Los tests de API crean sus datos con el fixture `createBarber` (`tests/support/fixtures.ts`). No mutes datos del seed en los tests.
- Toda reserva de test con `barberId: "any"` debe usar el fixture `anyBarberWindow` (franja reservada del domingo 22:00–23:59, exclusiva entre workers). `createBarber` no permite horarios en esa franja (DC-14).
- No ejecutes la suite contra la misma BD mientras alguien usa la app (por ejemplo, `next dev` y reservas manuales): las pruebas asumen datos controlados.
- Localiza los campos de formulario con `getByRole("textbox", { name })`, no con `getByLabel`: las pantallas visitadas quedan ocultas en el DOM y `getByLabel` también las encuentra.
- Para nombres con caracteres especiales en locators de "empieza por", usa `startsWith()` de `tests/support/layout.ts` (escapa el texto; "Corte + barba" rompía un `RegExp` sin escapar).
- Navegación pública: `AppNav` en `src/components/app/app-nav.tsx`, con su page object en `tests/pages/app-nav.ts`. Las pantallas que no son pestañas (Barberos, Contacto) se alcanzan desde los accesos rápidos de Inicio y desde Perfil.
- Revisa la salida `[WebServer]` de Playwright: los tests pueden pasar aunque el servidor registre errores (pasó con `Date.now()` en el prerender del panel).
- Para textos que también aparecen dentro de botones, usa `getByText(…, { exact: true })`: por defecto busca una subcadena sin distinguir mayúsculas ("Completada" coincide con "Marcar completada").
- Los tests del panel reutilizan la sesión de `tests/.auth/admin.json` (proyecto `setup`). No cierres esa sesión en un test; si necesitas probar "Salir", inicia una sesión propia.
- Las páginas del panel leen la sesión mediante `getAdminAccess()` (`src/features/admin/auth.ts`), siempre dentro de `<Suspense>`.
