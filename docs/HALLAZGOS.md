# Registro de hallazgos de calidad

Registro vivo de los defectos y riesgos encontrados en auditorías y pruebas, con su evidencia y estado. Las decisiones de diseño asociadas están en `DECISIONS.md` y la trazabilidad de pruebas en `TEST_CASES.md`.

**Estados:**
- `ABIERTO`: confirmado y sin corregir.
- `CORREGIDO`: corrección aplicada y prueba de regresión en verde.
- `EN PRUEBAS`: pruebas creadas; el resultado reveló otro hallazgo.

**Origen:** auditoría técnica y de QA de los Sprints 0–3 (23/11/2026), salvo que se indique otra cosa.

| ID | Severidad | Estado | Resumen | Versión / referencia |
|---|---|---|---|---|
| DC-01 | Alta | CORREGIDO | Una reserva anónima con un teléfono existente reescribía el nombre y el correo del cliente en todas sus citas | `v0.3.1-audit-fixes`, T-030 |
| DC-02 | Alta | CORREGIDO | Completar una cita futura liberaba el horario y permitía una doble reserva | `v0.3.1-audit-fixes`, T-031, D-017 |
| DC-08 | Media | CERRADO (pruebas creadas; derivó en DC-13, ya corregido) | TC-014 y TC-013 no ejercitaban los manejadores de carrera de `create_booking` | `tests/api/db-concurrency.spec.ts` (T-01 a T-04) |
| DC-12 | Baja | ABIERTO | Retirar el rol a un administrador durante un render en curso provoca un 500 en lugar de "Sin acceso" | ver abajo |
| DC-13 | Media | CORREGIDO | Las inserciones simultáneas en el mismo horario podían acabar en `40P01 deadlock detected` (→ 500) en lugar de `slot_taken` (→ 409) | migración `20261126000000_booking_barber_lock.sql`, T-032 |
| DC-14 | Media | CORREGIDO | RP-04 confirmado: "cualquier barbero" asignaba barberos de tests paralelos (500 en la prueba y fallo de clave foránea en la limpieza ajena) | fixture `anyBarberWindow`, T-033 |

Los hallazgos DC-03 a DC-07, DC-09 a DC-11 y RP-01 a RP-17 siguen `ABIERTO` según el informe de auditoría.

---

## DC-08 · Integridad transaccional de `create_booking` bajo carreras reales

**Diseño de las pruebas** (`tests/api/db-concurrency.spec.ts`, proyecto `api`):
- Cada sesión es una conexión `pg` propia, con rol `service_role` y `application_name` etiquetado. Llama a `public.create_booking` **sin pasar por la API**, así que no hay comprobación previa en Node.
- Una barrera hace que todas las sesiones disparen a la vez.
- La primera sesión **que tiene éxito** mantiene su transacción abierta hasta que las demás están bloqueadas o han terminado. Un monitor cuenta en `pg_stat_activity` (`wait_event_type = 'Lock'`) las sesiones bloqueadas, y solo entonces se hace `COMMIT`.

| Prueba | Escenario | Resultado (15 repeticiones, 1 worker) |
|---|---|---|
| T-01 | 8 sesiones, mismo barbero y hora, claves distintas | **Integridad: siempre 1 cita.** Antes de DC-13: 16/50 con `40P01`. Después: ✅ 50/50 (1 worker) y 50/50 (4 workers) |
| T-02 | Dos candidatos; el primero queda ocupado por una transacción concurrente abierta | ✅ 15/15: la sesión se bloquea en el primero y, tras el `COMMIT`, la rama `exclusion_violation` la lleva al segundo |
| T-03 | 5 sesiones con la misma clave de idempotencia y el mismo contenido | ✅ 15/15: 1 cita; 4 repeticiones (`created = false`) de la misma cita; ningún error |
| T-04 (añadida con DC-13) | Reservas simultáneas a dos barberos distintos, una con la transacción abierta | ✅ 15/15: la segunda termina en 6–10 ms sin esperar (el bloqueo por barbero no serializa de más) |

**Detalle de T-01 antes de DC-13** (10 ejecuciones, resultado por sesión):

| Ejecuciones | Bloqueadas antes del commit | Rechazos |
|---|---|---|
| 7 | 7 | 7 × `P0001 slot_taken` ✔ |
| 3 | 0 | 7 × `40P01 deadlock detected` ✘ |

**Conclusión:**
- **La garantía de no tener doble reserva se cumple en todas las ejecuciones observadas.**
- Las ramas `exclusion_violation` (T-02) y `unique_violation` (T-03) funcionan bajo carrera real.
- El contrato de error no se cumplía cuando las inserciones coincidían exactamente (DC-13, corregido; ver abajo).

---

## DC-12 · Rol retirado durante un render en curso → error 500

- **Severidad:** baja.
- **Estado:** ABIERTO, documentado sin corregir por decisión del equipo.
- **Detectado en:** la verificación de DC-01/DC-02, como un error en el log del servidor (`Failed to load settings: Cannot coerce the result to a single JSON object`) sin que ningún test fallara.
- **Archivos:**
  - `src/features/admin/queries.ts` (`getTimeZone`, con `.single()`);
  - `src/features/admin/auth.ts` (`getAdminAccess`);
  - `src/app/admin/(panel)/page.tsx`.
- **Descripción:** `getAdminAccess()` comprueba `is_admin()` al principio de la petición. Si el rol se retira entre esa comprobación y las consultas siguientes, RLS devuelve 0 filas, `.single()` lanza un error y la página termina en 500 en lugar de mostrar "Sin acceso". La siguiente petición sí muestra "Sin acceso".
- **Evidencia:**
  - el test `admin.spec.ts › retirar el rol bloquea el panel`, repetido 40 veces con 4 workers, produjo el error **11 veces**;
  - el resto de tests del panel, repetidos 3 veces (46 ejecuciones), **0 veces**.
- **Riesgo:** bajo. Afecta solo a quien pierde el acceso en ese preciso instante. No expone datos: RLS no devuelve filas.
- **Recomendación:** tratar como "sin acceso" el caso de 0 filas por RLS en las consultas del panel (`maybeSingle` + `AccessDenied`). Opcionalmente, en el test, esperar a que la agenda termine de cargar antes de retirar el rol.
- **Prueba adicional:** retirar el rol mientras una petición está detenida (`page.route` que retiene la respuesta) y comprobar que se ve "Sin acceso" y que no hay error en el log.

## DC-13 · Interbloqueo (`40P01`) con reservas simultáneas al mismo horario

- **Severidad:** media.
- **Estado:** CORREGIDO, pendiente de commit.
- **Detectado por:** T-01 (DC-08).

**Causa.** Cuando varias transacciones insertaban a la vez filas que chocan en `appointments_no_overlap`, cada una esperaba la fila *sin confirmar* de otra al comprobar la restricción. PostgreSQL detectaba el ciclo tras `deadlock_timeout` (1 s) y abortaba con `40P01`. `create_booking` solo captura `exclusion_violation` y `unique_violation`, así que el error llegaba a la API como 500. La integridad nunca se perdió: solo sobrevivía una transacción.

**Corrección** (migración `20261126000000_booking_barber_lock.sql`, decisión T-032):
- `create_booking` adquiere `pg_advisory_xact_lock(hashtextextended(booking:barber: || barber_id, 0))` para **todos los candidatos**, en orden ascendente de clave, **después** del alta del cliente y **antes** del bucle de inserción.
- Las perdedoras hacen cola en el bloqueo. Cuando les llega el turno, la fila ganadora ya está confirmada y la rama existente `exclusion_violation` devuelve `slot_taken`.
- **No se captura ni se traduce ningún error nuevo**: si en el futuro apareciera `40P01` o `57014`, seguiría llegando como 500 visible.

**Evidencia:**

| Prueba | Antes | Después |
|---|---|---|
| T-01 × 50 (1 worker) | 34 ✅ / **16 ❌** (7 × `40P01` en cada fallo); duración máxima 7.179 ms | **50 ✅**; 7 × `slot_taken` en cada ejecución; esperas: `advisory×7` en las 50; duración máxima 183 ms |
| T-01 × 50 (4 workers) | — | **50 ✅**; `advisory×7` en las 50; duración máxima 230 ms |
| T-02 / T-03 / T-04 × 15 | 15/15, 15/15, — | 15/15, 15/15, 15/15 |
| TC-014 vía API × 20 (4 workers) | 3 fallos de 20 en el estrés mixto, con `40P01`/`57014` en el log | **20/20**; 1×201 + 9×409 y 1 cita en BD por ejecución; **0 líneas** de error en el log |
| Estrés mixto (db-concurrency + bookings.spec) × 20, 4 workers | 17 fallos | **361/361**; 0 errores en el log |
| Suite completa | — | 205 ✅ / 27 omitidos / 0 ❌; 0 líneas `[WebServer]` |

**Notas:**
- **Bloqueo cooperativo:** un `INSERT` directo en `appointments` (no existe en el código; solo en tests con `postgres`) no lo toma. En ese caso la restricción sigue garantizando la integridad.
- **Coste:** las reservas de un mismo barbero se serializan, y "cualquier barbero" bloquea a todos los candidatos durante su transacción. Medido: ~150 ms para resolver 8 sesiones simultáneas, y 6–10 ms para un barbero distinto mientras otro está bloqueado (T-04).
- **Ajuste del arnés:** en T-03, las sesiones que terminan en repetición confirman al instante, como cada RPC de PostgREST en producción. Mantenerlas abiertas retenía el bloqueo y colgaba el propio arnés (observado en `pg_stat_activity`: una sesión `idle in transaction` con el bloqueo y el resto en `advisory`). No se cambió ninguna aserción.

## DC-14 · Interferencia entre tests por "cualquier barbero" (RP-04 confirmado)

- **Severidad:** media (fiabilidad de la suite).
- **Estado:** CORREGIDO, pendiente de commit. No afecta al producto: solo a la infraestructura de pruebas.

**Causa.** Una reserva con `barberId: "any"` considera todos los barberos activos, incluidos los que crean tests paralelos (todos abren los domingos de 08:00 a 22:00 como mucho). Si la asignación caía en el barbero de otro test, había dos síntomas:
- la limpieza de ese otro test borraba la cita antes de que la API la leyera, y la prueba recibía un 500 (`Failed to load appointment`);
- o la cita llegaba entre el borrado de citas y el del barbero ajeno, y su limpieza fallaba con `appointments_barber_id_fkey`.

**Corrección** (`tests/support/fixtures.ts`, decisión T-033):
- **Franja reservada:** domingo 22:00–23:59 (`ANY_BARBER_WINDOW`), exclusiva para tests de "cualquier barbero". `createBarber` **lanza un error** si un barbero normal cierra después de las 22:00, así que la regla queda impuesta en código.
- **Fixture `anyBarberWindow`:** toma un bloqueo advisory **de sesión** de PostgreSQL (`e2e:any-barber-window`) mientras dura el test, para que solo un test a la vez (en cualquier worker) use la franja. Crea sus barberos dentro de ella y los elimina **antes** de liberar el bloqueo. Si el worker muere, PostgreSQL libera el bloqueo al cerrarse la conexión.
- El test de "cualquier barbero" usa la franja y su aserción es ahora **más estricta**: la cita debe caer en *su* barbero libre, no solo en "uno distinto del ocupado".
- Test nuevo que comprueba la regla de la franja.

**Evidencia** (proyecto `api`, `--repeat-each 30 --workers 4`, sin reintentos):

| Ejecución | Resultado | Log del servidor |
|---|---|---|
| Antes | 1.168 ✅ / **3 ❌** (2 × 500 en "cualquier barbero"; 1 × clave foránea en la limpieza de "rechaza un servicio inactivo") | 2 × `Failed to load appointment` |
| Después, tanda 1 | **1.201/1.201** ✅ (incluye 30 del test de la franja) | 0 líneas |
| Después, tanda 2 | **1.201/1.201** ✅ | 0 líneas |
| "Cualquier barbero" + regla × 30, 4 workers | 61/61 ✅ (serializados por el bloqueo, 18 s) | 0 líneas |

