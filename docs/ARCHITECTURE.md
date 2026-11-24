# Arquitectura Técnica Propuesta

## 1. Decisión tecnológica
Propuesta inicial:
- Next.js con App Router y TypeScript.
- Tailwind CSS para estilos.
- Supabase PostgreSQL para persistencia.
- Supabase Auth para acceso administrativo.
- Supabase Storage para imágenes, si se requiere.
- Playwright Test para pruebas E2E/API.
- GitHub Actions para CI.

Validar hosting, dominio, presupuesto, experiencia del equipo y requisitos del cliente antes de cerrar estas decisiones.

## 2. Vista lógica

```text
Navegador / PWA
      |
      v
Next.js
  |-- Sitio público
  |-- Flujo de reservación
  |-- Panel administrativo protegido
  |-- Route Handlers / Server Actions
      |
      v
Supabase
  |-- Auth
  |-- PostgreSQL
  |-- Storage (opcional)
```

Playwright se ejecuta contra un entorno de pruebas desplegado o local, no contra producción para pruebas destructivas.

## 3. Módulos sugeridos
- `marketing`: inicio, servicios, barberos, galería, contacto.
- `booking`: selección de servicio, barbero, fecha, slots y confirmación.
- `admin`: autenticación, agenda, detalle y cambios de estado.
- `availability`: cálculo de disponibilidad y reglas de agenda.
- `shared`: componentes, validaciones, tipos y utilidades.

## 4. Modelo de datos inicial

> **Implementado en el Sprint 2.** La fuente de verdad es `supabase/migrations/`. Diferencias con la propuesta original:
> - `business_hours` se convirtió en `opening_hours` con `barber_id` opcional (nulo = horario general) (T-017).
> - `barber_schedule_overrides` se convirtió en `schedule_blocks` (bloqueos con `barber_id` opcional). Las `special_hours` quedan pendientes.
> - `appointments` añade `blocked_until` (fin + margen, T-018), `idempotency_key` única, un snapshot de `service_name`/`price_cents` y la restricción `appointments_no_overlap`.
> - `customers.phone` es único, en formato E.164.
> - Nueva tabla `booking_settings` (fila única) con zona horaria y reglas de agenda.
> - Sprint 3: `profiles` (rol `admin`), `is_admin()`, políticas RLS de solo lectura para admins y `admin_set_appointment_status()` como única vía de escritura, auditada en `appointment_events`.
> - Corrección de auditoría (DC-01/DC-02): `appointments.customer_name` y `customer_email` (copia de los datos de cada reserva; `customers` ya no se sobrescribe), `completed` cuenta como horario ocupado y solo se puede completar una cita ya empezada. Ver T-030, T-031 y D-017.
> - DC-13: `create_booking` serializa por barbero con `pg_advisory_xact_lock` antes de insertar, lo que elimina el interbloqueo `40P01` entre reservas simultáneas (T-032).

### `profiles`
- `id` UUID, referencia al usuario de Auth.
- `full_name`.
- `role`: `admin`, `barber` (si se implementan cuentas de barbero).
- `active`.

### `barbers`
- `id`.
- `display_name`.
- `bio`.
- `photo_path`.
- `active`.

### `services`
- `id`.
- `name`.
- `description`.
- `price`.
- `duration_minutes`.
- `active`.

### `customers`
- `id`.
- `name`.
- `phone`.
- `email` (opcional si el negocio lo permite).

### `business_hours`
- `id`.
- `weekday`.
- `opens_at`.
- `closes_at`.
- `is_closed`.

### `barber_schedule_overrides`
- `id`.
- `barber_id`.
- `starts_at`.
- `ends_at`.
- `type`: `unavailable` o `special_hours`.
- `reason` (opcional).

### `appointments`
- `id`.
- `barber_id`.
- `service_id`.
- `customer_id`.
- `starts_at` (timestamptz).
- `ends_at` (timestamptz).
- `status`: `pending`, `confirmed`, `cancelled`, `completed` (`pending`, `confirmed` y `completed` ocupan el horario; `cancelled` lo libera).
- `created_at`.
- `updated_at`.

### `appointment_events` (recomendado)
- `id`.
- `appointment_id`.
- `actor_id` (nullable para acciones públicas).
- `event_type`.
- `old_values` / `new_values` (JSONB acotado).
- `created_at`.

## 5. Regla de disponibilidad
1. Recibir servicio, barbero y fecha.
2. Obtener horario laboral aplicable.
3. Aplicar descansos, excepciones y bloqueos.
4. Generar posibles slots según duración y granularidad acordada.
5. Excluir intervalos que se solapen con citas activas.
6. Mostrar slots al usuario.
7. Al confirmar, volver a validar disponibilidad en servidor dentro de una operación atómica.
8. Si otro usuario tomó el horario, rechazar la operación y pedir elegir otro slot.

No confiar en que el slot siga libre solo porque apareció disponible unos segundos antes.

### Solapamiento
Dos intervalos se solapan cuando:
`new_start < existing_end AND new_end > existing_start`

La implementación debe considerar únicamente estados que bloqueen agenda (por ejemplo `pending` y `confirmed`, según política acordada). Definir expiración para pendientes si se implementa retención temporal.

Para PostgreSQL, evaluar una restricción de exclusión sobre rangos de tiempo por barbero, o una operación transaccional equivalente que impida carreras concurrentes. No resolverlo únicamente con una consulta previa desde la aplicación.

## 6. Seguridad
- Habilitar RLS en tablas expuestas por Supabase.
- Visitantes solo pueden leer datos públicos activos y crear reservaciones mediante operación controlada.
- No exponer datos personales de clientes en endpoints públicos.
- Solo administradores pueden consultar y modificar agenda completa.
- Verificar rol en servidor; ocultar botones no es autorización.
- Usar variables de entorno y nunca subir secretos al repositorio.
- Limitar y validar entradas.
- Proteger acciones sensibles contra abuso con rate limiting/captcha si el riesgo lo amerita.
- Registrar cambios administrativos relevantes.

## 7. PWA
- Manifest con `name`, `short_name`, `start_url`, `display`, colores e iconos.
- Service Worker para recursos estáticos y shell de aplicación.
- No cachear respuestas privadas del panel ni datos personales sin una política explícita.
- Mostrar estado offline.
- Permitir consultar contenido público cacheado si se define.
- Deshabilitar confirmación de citas sin conexión.
- Probar instalación en dispositivos/navegadores compatibles; el comportamiento varía entre plataformas.

## 8. Responsive y accesibilidad
Breakpoints de referencia, ajustables según diseño:
- móvil: 360–767 px.
- tablet: 768–1023 px.
- escritorio: 1024 px en adelante.

Criterios:
- navegación móvil clara;
- targets táctiles cómodos;
- calendario usable sin zoom;
- formularios de una columna en móvil;
- tablas administrativas transformadas en cards/listados cuando sea necesario;
- foco visible, labels y semántica HTML.

## 9. Observabilidad y despliegue
- Entornos separados: local, staging y producción.
- Migraciones versionadas.
- Seed de datos ficticios para pruebas.
- Logs sin información personal innecesaria.
- Health check básico.
- CI: lint, typecheck, pruebas unitarias/API/E2E seleccionadas.
- Despliegue a producción con aprobación y respaldo de base de datos.
