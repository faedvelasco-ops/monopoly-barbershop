# Catálogo inicial de casos de prueba

Los datos de ejemplo deben ser ficticios. Los pasos y resultados se ajustarán cuando el cliente confirme reglas de negocio.

| ID | Módulo | Escenario | Resultado esperado | Prioridad | Tipo |
|---|---|---|---|---|---|
| TC-001 | Home | Cargar página principal | Se muestra contenido principal sin error | P2 | E2E |
| TC-002 | Navegación | Navegar a servicios y contacto | Cada enlace lleva a la sección/ruta correcta | P2 | E2E |
| TC-003 | Responsive | Abrir sitio en viewport móvil | No hay overflow horizontal y los controles son usables | P1 | E2E |
| TC-004 | Servicios | Consultar catálogo | Se muestran servicios activos | P2 | E2E |
| TC-005 | Servicios | Revisar precio y duración | Los datos coinciden con el servicio configurado | P1 | E2E/API |
| TC-006 | Barberos | Consultar barberos activos | Solo se muestran perfiles activos/publicables | P2 | E2E |
| TC-007 | Booking | Crear reservación válida | Se guarda una cita y se muestra resumen/confirmación | P0 | E2E |
| TC-008 | Booking | Intentar reservar fecha pasada | La fecha no se puede seleccionar o el servidor rechaza | P1 | E2E/API |
| TC-009 | Booking | Reservar un horario ocupado | El sistema rechaza la cita y ofrece actualizar disponibilidad | P0 | API/E2E |
| TC-010 | Booking | Consultar disponibilidad por barbero | Solo aparecen slots válidos para ese barbero | P0 | API/E2E |
| TC-011 | Booking | Servicio cuya duración ocupa varios intervalos | El slot solo aparece si cabe toda la duración y buffers | P1 | Unit/API |
| TC-012 | Booking | Enviar formulario incompleto | Se muestran validaciones y no se crea la cita | P1 | E2E |
| TC-013 | Booking | Enviar dos veces la misma solicitud | No se crean citas duplicadas | P0 | API |
| TC-014 | Booking | Dos solicitudes concurrentes al mismo slot | Solo una operación se confirma | P0 | API/Integración |
| TC-015 | Admin | Iniciar sesión con credenciales válidas | Acceso al panel autorizado | P1 | E2E |
| TC-016 | Admin | Iniciar sesión con credenciales inválidas | Acceso denegado y mensaje seguro | P1 | E2E |
| TC-017 | Admin | Cambiar estado/reprogramar cita | El cambio persiste y se refleja en agenda | P1 | E2E |
| TC-018 | Admin | Cancelar una cita | Estado cancelado y slot liberado según política | P0 | E2E/API |
| TC-019 | PWA | Validar manifest y service worker | Manifest válido y SW registrado | P2 | E2E |
| TC-020 | PWA | Abrir aplicación sin conexión | Se muestra fallback/contenido cacheado; no se confirma cita | P1 | E2E/manual |

## Datos de prueba sugeridos
- Servicio A: corte clásico, duración y precio ficticios configurables.
- Servicio B: corte + barba, duración y precio ficticios configurables.
- Barbero A y Barbero B: perfiles de prueba.
- Cliente único por ejecución.
- Fecha futura dentro de horario laboral.
- Un slot ocupado y otro disponible.

No codificar precios, duraciones ni horarios ficticios como si fueran datos reales del negocio.

## Plantilla para ampliar casos
- ID:
- Historia/requisito relacionado:
- Objetivo:
- Precondiciones:
- Datos:
- Pasos:
- Resultado esperado:
- Prioridad:
- Tipo (unit/API/E2E/manual):
- Automatizable: sí/no/parcial
- Observaciones:

## Trazabilidad (actualizada en el Sprint 3)

| ID | Estado | Dónde se cubre |
|---|---|---|
| TC-001 | ✅ Automatizado | `tests/e2e/smoke.spec.ts` |
| TC-002 | ✅ Automatizado | `tests/e2e/smoke.spec.ts` |
| TC-003 | ✅ Automatizado | `smoke.spec.ts`, `catalog.spec.ts`, `booking.spec.ts` (todos los pasos), 4 viewports |
| TC-004 | ✅ Automatizado | `tests/e2e/catalog.spec.ts` |
| TC-005 | ✅ Automatizado | `tests/e2e/catalog.spec.ts` (valores leídos de la BD) |
| TC-006 | ✅ Automatizado | `catalog.spec.ts` + RLS en `tests/api/security.spec.ts` |
| TC-007 | ✅ Automatizado | UI: `booking.spec.ts` · API: `tests/api/bookings.spec.ts` |
| TC-008 | ✅ Automatizado | Unit: `slots.test.ts` · API: `bookings.spec.ts`, `availability.spec.ts` |
| TC-009 | ✅ Automatizado | API: `bookings.spec.ts` · UI (carrera mientras el cliente escribe): `booking.spec.ts` |
| TC-010 | ✅ Automatizado | `tests/api/availability.spec.ts` |
| TC-011 | ✅ Automatizado | Unit: `src/features/availability/slots.test.ts` · API: `availability.spec.ts` |
| TC-012 | ✅ Automatizado | UI: `booking.spec.ts` · API: `bookings.spec.ts` |
| TC-013 | ✅ Automatizado | API: reintento secuencial y 5 envíos simultáneos idénticos · BD (carrera real, rama `unique_violation`): T-03 en `tests/api/db-concurrency.spec.ts` |
| TC-014 | ✅ Automatizado | API: 10 solicitudes concurrentes (1×201 + 9×409; puede resolverse en la comprobación previa de Node). BD con carrera real demostrada (`pg_stat_activity`): T-01 (8 sesiones, 50/50), T-02 (alternativa al siguiente candidato) y T-04 (sin serialización entre barberos) en `db-concurrency.spec.ts`. El `40P01` de DC-13 está corregido (T-032) |
| TC-015 | ✅ Automatizado | `tests/e2e/admin.spec.ts` (incluye volver al destino pedido) |
| TC-016 | ✅ Automatizado | `admin.spec.ts`: mismo mensaje para contraseña errónea y correo inexistente |
| TC-017 | ✅ Automatizado | UI: `admin.spec.ts` (persistencia + historial, sobre una cita ya empezada) · BD: transiciones inválidas y auditoría en `tests/api/admin-security.spec.ts` |
| TC-018 | ✅ Automatizado | UI con doble confirmación + el horario vuelve a ofrecerse (`admin.spec.ts`) · BD (`security.spec.ts`) |
| TC-019 | 🟡 Parcial | Manifest e iconos (`pwa.spec.ts`). Service worker en el Sprint 4. |
| TC-020 | 🟡 Parcial | Confirmación bloqueada sin conexión (`booking.spec.ts`, PWA-006). Fallback offline en el Sprint 4. |

Regresiones de la auditoría: DC-01/E1 (`tests/api/integrity.spec.ts` y `admin.spec.ts`: misma persona por teléfono no altera al cliente ni a su historial), DC-02/E2 (`integrity.spec.ts`: completar una cita futura se rechaza y una cita completada sigue ocupando su horario; `admin.spec.ts`: la UI no ofrece completar una cita futura; `status.test.ts`: regla en TS).

Comprobaciones adicionales: autorización del panel sin pasar por la UI (usuario sin rol, anónimo, registro público bloqueado, rol retirado en caliente, redirección abierta, cierre de sesión solo en un dispositivo); accesibilidad WCAG 2.1 AA con axe (`a11y.spec.ts` y pasos de reserva), RLS y permisos con la clave pública (`security.spec.ts`), y resaltado visual de la selección.

## Rediseño como app (criterios de aceptación)

`tests/e2e/app-shell.spec.ts` (tag `@app`), en 4 tamaños de pantalla:

| Criterio | Prueba |
|---|---|
| AC-1 barra inferior fija al desplazarse | Posición idéntica antes y después del scroll, anclada al borde inferior (< 1024 px) |
| AC-2 los cinco elementos navegan | Inicio, Mis citas, Servicios, Perfil y Reservar: URL, h1, `aria-current` y sin overflow |
| AC-3 el botón central abre el flujo existente | Paso 1 de 4, sin barra de pestañas y con botón de cerrar; también por teclado |
| AC-4/AC-5 reserva completa y citas visibles | Reserva desde el botón central → cita en BD → aparece en Mis citas y como próxima en Inicio |
| AC-6 datos del cliente | Perfil: guardar, persistir tras recargar, saludo, prellenado del flujo, borrar; validación |
| AC-7 autenticación sin regresiones | `admin.spec.ts` y `admin-security.spec.ts` completos + enlace "Acceso para el personal" |
| AC-8 sin errores de consola | `console.error` y `pageerror` vacíos al recorrer las 5 secciones |
| AC-9 móvil y escritorio | Barra lateral a partir de 1024 px y contenido a su derecha |
| AC-10 contenido no oculto | El último elemento de Inicio, Perfil y Servicios queda por encima de la barra tras el scroll |
| Pie académico (D-019) | Con `NEXT_PUBLIC_ACADEMIC_FOOTER=1` (en el build y en el proceso de pruebas): visible con sus 4 datos y el logo, por encima de la barra y sin overflow. Sin la variable: no existe. Nunca dentro de `/reservar` |
| Accesibilidad | axe WCAG 2.1 AA en Mis citas y Perfil (y en las páginas públicas en `a11y.spec.ts`) |

`smoke.spec.ts` se adaptó: TC-002 navega con la nueva barra (Contacto, desde los accesos rápidos de Inicio). Las pruebas del menú hamburguesa, que ya no existe, se sustituyeron por AC-1, AC-2, AC-3 y la de teclado.
