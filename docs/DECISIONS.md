# Registro de decisiones

Cada decisión indica su estado:
- `PROVISIONAL`: suposición reversible, pendiente de confirmar con el cliente.
- `ACEPTADA`: confirmada por el equipo o el cliente.

Al confirmar o cambiar una decisión, actualizar también `REQUIREMENTS.md` u `OPEN_QUESTIONS.md`.

## Producto y agenda

| ID | Decisión | Estado | Ref. |
|---|---|---|---|
| D-001 | Las citas se confirman automáticamente (`confirmed`). Será configurable en `booking_settings`. | PROVISIONAL | BOOK-012, OQ #1 |
| D-002 | El cliente puede elegir un barbero concreto o "cualquier barbero". La asignación ocurre en la base de datos. | PROVISIONAL | BOOK-002, OQ #2 |
| D-003 | Datos obligatorios del cliente: nombre y teléfono. El correo es opcional. | PROVISIONAL | BOOK-005, OQ #12 |
| D-004 | Los horarios se ofrecen cada 15 minutos. No hay margen entre citas. | PROVISIONAL | BOOK-014, OQ #8 |
| D-005 | Anticipación mínima de 2 h y máxima de 30 días. Se permite reservar el mismo día. | PROVISIONAL | BOOK-013, OQ #6–7 |
| D-006 | Un solo rol (`admin`). Los barberos no tienen cuenta en el MVP. | PROVISIONAL | OQ #15 |
| D-007 | El cliente no cancela ni reprograma por su cuenta en el MVP. Solo lo hace el admin. | PROVISIONAL | BOOK-011, OQ #10 |
| D-008 | Zona horaria `America/Mexico_City` como valor de ejemplo, centralizado en `src/config/site.ts`. | PROVISIONAL | OQ #27 |

## Marca y contenido

| ID | Decisión | Estado | Ref. |
|---|---|---|---|
| D-010 | Dirección visual: fondo carbón (`ink`) con acento latón (`brass`). Tipografía Fraunces para títulos e Inter para texto. Tokens en `src/app/globals.css`. | ACEPTADA (provisional hasta tener la marca del cliente) | OQ #19 |
| D-012 | Moneda MXN y formato `es-MX` como placeholders (`siteConfig.currency`). Servicios, precios, barberos y contacto de ejemplo viven en `src/features/catalog/placeholder-data.ts` y la UI los marca como "de ejemplo". | PROVISIONAL | OQ #3, #21 |
| D-013 | Zona horaria y reglas de agenda en `public.booking_settings` (fuente única). Contacto en `siteConfig.contact`. Prefijo telefónico por defecto `+52`. | PROVISIONAL | OQ #12, #27 |
| D-014 | En el paso de fecha se preselecciona el primer día con horario. Las horas se agrupan en mañana, tarde y noche. Los días sin horario aparecen deshabilitados, con "(cerrado)" en su nombre accesible. | PROVISIONAL | UX, a validar con el cliente |
| D-015 | Acceso al panel con correo y contraseña (Supabase Auth), sin registro público. | PROVISIONAL (propuesto en el Sprint 3, sin respuesta del cliente) | ADM-001, OQ #13–14 |
| D-016 | Agenda diaria en lista con filtro por barbero y navegación por días. Sin vista semanal en el MVP. Reprogramar (ADM-007) queda pendiente. | PROVISIONAL | OQ #17, ADM-007 |
| D-017 | Una cita se puede marcar como completada **desde su hora de inicio**, no desde su hora de fin. Se cambia en un solo sitio en SQL (`admin_set_appointment_status`) y en TS (`allowedNextStatuses`). | PROVISIONAL (interpretación de "momento permitido") | DC-02, ADM-005 |
| D-018 | **"Mis citas", "próxima cita" y "Perfil" usan datos del dispositivo** (`localStorage`, `src/features/device`). Se guarda la respuesta real de `POST /api/bookings` y los datos de contacto que el cliente decide recordar. No reflejan cambios posteriores (por ejemplo, una cancelación del admin), no se sincronizan entre dispositivos y no permiten cancelar. Se pueden borrar desde Perfil. | PROVISIONAL (opción A elegida por el equipo) | No existen cuentas de cliente, y el rediseño prohíbe cambiar auth, RLS, API o esquema. La solución completa (OTP y cancelación, BOOK-011) es un proyecto aparte. |
| D-019 | **Pie de página académico (Práctica 8, CUCEI) detrás de `NEXT_PUBLIC_ACADEMIC_FOOTER=1`.** Muestra alumno, materia, profesor, calendario y logo de CUCEI (`src/config/academic.ts`, `AcademicFooter`). Solo se activa en el despliegue de la práctica; el sitio del cliente se compila sin la variable. No aparece dentro del flujo de reserva. | ACEPTADA (datos reales del alumno, 28/11/2026) | El profesor aceptó este proyecto como entrega (28/11/2026). El mismo código sirve al cliente sin exponer datos del alumno. |
| D-020 | **Datos reales del negocio en `siteConfig`:** dirección, teléfono, Instagram y logotipo. Se usa una copia del logo, `public/brand/monopoly-logo.jpg`, sin la última fila de píxeles grises del original, en la marca de la barra superior y lateral (`Brand`) y en la tarjeta principal de Inicio. El WhatsApp es el mismo número del teléfono (confirmado). Servicios, equipo, horario y foto de la fachada siguen siendo de ejemplo. | ACEPTADA | Datos entregados por el cliente (29/11/2026). |
| D-021 | **Horario del negocio: todos los días de 08:00 a 22:00** (`supabase/seed.sql`), mostrado como "Todos los días". Es un cambio de datos, no de esquema, así que no lleva migración. En la BD local se aplicó con un `delete` e `insert` solo de las filas con `barber_id` nulo, sin `db reset`, para conservar las citas creadas a mano. **Restricción:** el domingo no puede cerrar después de las 22:00, porque la franja de 22:00 a 23:59 está reservada a las pruebas de "cualquier barbero" (DC-14). El fixture `anyBarberWindow` lo comprueba y falla con un mensaje claro. | ACEPTADA | Confirmado por el cliente (29/11/2026). |
| D-011 | Nombre comercial confirmado: "Monopoly's Barbershop" (29/11/2026). El eslogan y los textos siguen siendo placeholders marcados con `PLACEHOLDER` en `src/config/site.ts`. | ACEPTADA (nombre); PROVISIONAL (textos) | OQ #18 |

## Técnicas

| ID | Decisión | Estado | Motivo |
|---|---|---|---|
| T-001 | Next.js 16.4 (App Router) con `cacheComponents` y `partialPrefetching` activados, como trae el scaffold. | ACEPTADA | Shell estático rápido y base para la navegación offline. |
| T-002 | pnpm como gestor de paquetes. | ACEPTADA | Elegido por el equipo. |
| T-003 | Unit tests con Vitest (`src/**/*.test.ts`). E2E y API con Playwright (`tests/`). | ACEPTADA | Las reglas de disponibilidad se prueban en milisegundos y sin navegador. |
| T-004 | Proyectos de Playwright por viewport (360, 390, 768, 1440), todos en Chromium hasta el Sprint 4. | ACEPTADA | QA_STRATEGY §8. |
| T-005 | La doble reserva se evita con una restricción de exclusión en PostgreSQL (`btree_gist` sobre `tstzrange` por barbero). | ACEPTADA (se implementa en el Sprint 2) | ARCHITECTURE §5. |
| T-006 | Las reservas pasan por `POST /api/bookings`, que llama a la función `create_booking()`, y llevan una `idempotency_key` única. | ACEPTADA (Sprint 2) | Permite pruebas de API y evita duplicados (TC-013). |
| T-007 | Service worker escrito a mano (`public/sw.js`) y manifest con `app/manifest.ts`. Sin `next-pwa`. | ACEPTADA (Sprint 1/4) | `next-pwa` no se mantiene. Así controlamos qué se guarda en caché. |
| T-008 | Las clases de Tailwind se combinan siempre con `cn()` (`tailwind-merge`). | ACEPTADA | Concatenar clases sin más provocó conflictos (`text-sm` contra `text-3xl`). |
| T-009 | Hosting: Vercel + Supabase Cloud. | PROVISIONAL | OQ #24–26 |
| T-010 | El motor de disponibilidad son funciones puras (`src/features/availability`) que reciben `now`, la zona horaria y los intervalos ocupados. El margen entre citas se aplica a ambos lados. Si una hora de apertura es ambigua al atrasar el reloj, se toma la segunda ocurrencia. | ACEPTADA | Testeable sin base de datos. ARCHITECTURE §5. |
| T-011 | Accesibilidad automática con axe (WCAG 2.1 A/AA) en E2E. El token `--color-subtle` se subió a `#86868e` para cumplir 4.5:1 en todas las superficies. | ACEPTADA | UX-004. axe detectó contraste insuficiente (3.5:1). |
| T-012 | Las páginas leen el catálogo mediante consultas asíncronas (`src/features/catalog/queries.ts`). En el Sprint 2 se cambia la fuente a Supabase sin tocar la UI. | ACEPTADA | Cambio de fuente de datos con impacto mínimo. |
| T-013 | Iconos PWA generados con `pnpm icons` a partir del monograma provisional. | ACEPTADA | Reproducible cuando llegue el logo. |
| T-014 | Validación de reservas en dos capas. (1) `POST /api/bookings` comprueba las reglas de negocio con el mismo motor que generó los horarios. (2) `create_booking()` y la restricción `appointments_no_overlap` garantizan atomicidad, que no haya solapes e idempotencia. La capa 2 es la autoridad. | ACEPTADA | Una sola implementación de las reglas de horario y una garantía real contra carreras. |
| T-015 | Permisos explícitos de mínimo privilegio. `anon`/`authenticated` solo pueden hacer `SELECT` sobre `services`, `barbers` y `opening_hours`, filtrado por RLS. `create_booking` y `get_busy_intervals` solo los ejecuta `service_role`. | ACEPTADA | Supabase ya no concede permisos por defecto. Llamar al RPC con la clave pública se saltaría la validación. |
| T-016 | Aislamiento de datos en tests: cada test de API crea sus propios barberos, que solo trabajan los domingos (día cerrado en el seed), y los borra al terminar. | ACEPTADA | Paralelismo sin colisiones ni dependencia del orden. |
| T-017 | `opening_hours.barber_id` nulo = horario general. Si un barbero tiene filas propias, solo se usan esas. | ACEPTADA | Cubre OQ #5 sin otra tabla. |
| T-018 | El margen entre citas se guarda por cita en `blocked_until`. La restricción de exclusión usa `[starts_at, blocked_until)`. | ACEPTADA | Una restricción de exclusión no puede leer la configuración. Así un cambio de margen no invalida citas existentes. |
| T-020 | Las opciones del flujo de reserva son radios nativos. El input transparente cubre toda la tarjeta: el clic cae en el radio y se conserva el comportamiento nativo de teclado y lector de pantalla. | ACEPTADA | Accesibilidad sin ARIA a medida y locators `getByRole("radio")` estables. |
| T-021 | `fieldset { min-inline-size: 0 }` global. | ACEPTADA | Por defecto el fieldset crecía al ancho de la tira de días (2256 px en un móvil de 390 px). Detectado por E2E. |
| T-022 | `/reservar` carga datos frescos en cada petición (`connection()` dentro de `Suspense`). Las páginas de marketing usan `use cache`. | ACEPTADA | Un barbero o servicio desactivado no debe poder reservarse ni un minuto después. |
| T-023 | La clave de idempotencia se genera al entrar en "Tus datos" y se reutiliza en los reintentos de ese envío. | ACEPTADA | Un doble clic o un reintento por red nunca duplica la cita. |
| T-024 | Autorización del panel en tres capas. (1) `proxy.ts` refresca la sesión y redirige si no hay sesión; es solo una comprobación rápida. (2) `getAdminAccess()` valida contra el servidor de Auth y comprueba `is_admin()`. (3) RLS y `admin_set_appointment_status()` en la BD son la autoridad. | ACEPTADA | SEC-002: ocultar botones no es autorización. |
| T-025 | "Salir" usa `signOut({ scope: "local" })`. | ACEPTADA | El valor por defecto (`global`) cerraba la sesión del admin en todos sus dispositivos. Detectado por E2E. |
| T-026 | El registro público se desactiva con `[auth] enable_signup = false`. `[auth.email] enable_signup` debe seguir en `true`. | ACEPTADA | En Supabase este segundo flag desactiva el proveedor de correo entero, incluido el login. |
| T-027 | Los estados terminales (`completed`, `cancelled`) no se reabren. | ACEPTADA | Reabrir una cancelada podría chocar con una reserva hecha después en ese horario. |
| T-028 | El panel llama a `connection()` antes de leer la sesión. | ACEPTADA | Con Cache Components, `Date.now()` (que usan "hoy" y las comprobaciones de caducidad de tokens) falla en el prerender aunque haya cookies. Los tests pasaban pero el servidor registraba errores. |
| T-029 | Las cuentas de admin se crean con `pnpm admin:create`. La contraseña viene de `ADMIN_PASSWORD` o se pide por consola, nunca como argumento. | ACEPTADA | Evita que quede en el historial del shell. Mínimo 12 caracteres. |
| T-030 | **DC-01.** Cada cita guarda una copia (`appointments.customer_name`, `customer_email`) de los datos escritos al reservar. `create_booking` nunca modifica un cliente existente (`on conflict (phone) do nothing`). `customers.full_name` es solo el nombre del primer registro con ese teléfono. El panel muestra la copia de la cita; el teléfono sale de `customers`. Migración `20261125000000_fix_customer_snapshot_and_completion.sql`. | ACEPTADA | Una reserva anónima con un teléfono ajeno reescribía el nombre y el correo de otro cliente en todas sus citas (auditoría, E1). Los nombres sobrescritos antes de la migración no se pueden recuperar. |
| T-031 | **DC-02.** (1) `admin_set_appointment_status` rechaza `completed` si `now() < starts_at` (error `too_early`). `allowedNextStatuses()` replica la regla en el servidor y la interfaz no muestra el botón. (2) `completed` cuenta como horario ocupado en `appointments_no_overlap` y en `get_busy_intervals`. `cancelled` sigue liberando el horario. | ACEPTADA | Completar una cita futura liberaba el horario y permitía una doble reserva (auditoría, E2). La capa (2) protege aunque una cita llegue a `completed` por otra vía. |
| T-032 | **DC-13.** `create_booking` serializa por barbero con `pg_advisory_xact_lock(hashtextextended('booking:barber:' \|\| barber_id, 0))`. Bloquea todos los candidatos de golpe, en orden ascendente de clave, después del alta del cliente y antes de insertar. No se capturan errores nuevos. Migración `20261126000000_booking_barber_lock.sql`. | ACEPTADA | Las inserciones simultáneas que chocan en la restricción de exclusión se esperaban mutuamente y terminaban en `40P01` (→ 500) en el 32 % de las ejecuciones de T-01. El orden global de los bloqueos evita ciclos. Es cooperativo: la restricción sigue siendo la garantía de integridad. |
| T-033 | **DC-14.** Los tests de "cualquier barbero" usan la franja reservada del domingo 22:00–23:59 mediante el fixture `anyBarberWindow` (bloqueo advisory de sesión entre workers). `createBarber` rechaza horarios que entren en esa franja. | ACEPTADA | "Cualquier barbero" depende del conjunto global de barberos activos. Sin aislamiento, se asignaban barberos de tests paralelos. |
| T-034 | **Rediseño como app.** Zona pública con navegación única `nav "Principal"`: barra inferior fija por debajo de 1024 px, con el botón central "Reservar" circular y elevado, y barra lateral a partir de 1024 px. Áreas seguras con `env(safe-area-inset-*)` + `viewportFit: "cover"`. `/reservar` se abre a pantalla completa (sin barra de pestañas, con botón de cerrar) para no tapar su barra Atrás/Continuar. Iconos SVG en línea, sin dependencias nuevas. El panel `/admin` no cambia. | ACEPTADA | Petición de rediseño mobile-first. El flujo de reserva, sus APIs, el esquema y RLS no cambian. |
| T-035 | `BookingFlow` admite dos props opcionales: `initialCustomer` (rellena "Tus datos" solo si están vacíos) y `onConfirmed` (se llama tras la confirmación del servidor). Sin ellas, el comportamiento es idéntico. | ACEPTADA | Integración mínima con "Mis citas" y "Perfil" sin reconstruir el flujo. |
| T-019 | Rate limiting de `POST /api/bookings` pendiente. Hoy solo hay honeypot. | PENDIENTE (Sprint 4) | Necesita un almacén compartido (p. ej. Upstash o Postgres). Hacerlo en memoria no funciona en serverless. |
