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
