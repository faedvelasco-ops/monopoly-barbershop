# Requisitos del Sistema

Convención: `MUST` = obligatorio para el MVP; `SHOULD` = recomendable; `PENDING` = decisión que requiere confirmación del cliente.

## 1. Sitio público

| ID | Requisito | Prioridad |
|---|---|---|
| PUB-001 | El sitio debe mostrar una página de inicio con identidad visual de la barbería. | MUST |
| PUB-002 | Debe existir una sección de servicios con nombre, descripción, precio y duración. | MUST |
| PUB-003 | Debe mostrar información de contacto y ubicación. | MUST |
| PUB-004 | Debe mostrar perfiles de barberos si el cliente proporciona la información. | SHOULD |
| PUB-005 | Debe mostrar galería/portafolio si el cliente proporciona fotografías. | SHOULD |
| PUB-006 | La navegación debe ser usable en móvil y escritorio. | MUST |
| PUB-007 | Debe mostrar estados de carga, error y contenido vacío cuando aplique. | MUST |

## 2. Reservaciones

| ID | Requisito | Prioridad |
|---|---|---|
| BOOK-001 | El usuario debe poder seleccionar un servicio activo. | MUST |
| BOOK-002 | El usuario debe poder seleccionar un barbero o “cualquier barbero”, según decisión del negocio. | PENDING |
| BOOK-003 | El sistema debe mostrar fechas reservables de acuerdo con horarios y reglas del negocio. | MUST |
| BOOK-004 | El sistema debe mostrar horarios disponibles para la fecha, servicio y barbero seleccionados. | MUST |
| BOOK-005 | El sistema debe solicitar los datos mínimos del cliente. | MUST |
| BOOK-006 | El sistema debe validar campos obligatorios y formatos. | MUST |
| BOOK-007 | El sistema debe impedir reservar en fechas pasadas. | MUST |
| BOOK-008 | El sistema debe impedir conflictos de agenda en servidor/base de datos. | MUST |
| BOOK-009 | El sistema debe guardar inicio, fin, servicio, barbero, cliente y estado de la cita. | MUST |
| BOOK-010 | El usuario debe recibir confirmación visual con resumen de la cita. | MUST |
| BOOK-011 | El usuario puede cancelar o reprogramar desde un enlace seguro. | PENDING |
| BOOK-012 | Debe definirse si las citas quedan confirmadas automáticamente o pendientes de aprobación. | PENDING |
| BOOK-013 | Debe definirse política de anticipación mínima y máxima para reservar. | PENDING |
| BOOK-014 | Debe definirse buffer entre citas y reglas de servicios consecutivos. | PENDING |

## 3. Panel administrativo

| ID | Requisito | Prioridad |
|---|---|---|
| ADM-001 | El panel debe requerir autenticación. | MUST |
| ADM-002 | Solo usuarios autorizados pueden acceder a funciones administrativas. | MUST |
| ADM-003 | El administrador puede consultar citas por día/fecha. | MUST |
| ADM-004 | El administrador puede consultar detalle de una cita. | MUST |
| ADM-005 | El administrador puede cambiar el estado de una cita. | MUST |
| ADM-006 | El administrador puede cancelar una cita. | MUST |
| ADM-007 | El administrador puede reprogramar una cita. | SHOULD |
| ADM-008 | El administrador puede gestionar servicios. | SHOULD |
| ADM-009 | El administrador puede gestionar barberos. | SHOULD |
| ADM-010 | El administrador puede configurar horarios y bloqueos. | SHOULD |

## 4. PWA y responsive

| ID | Requisito | Prioridad |
|---|---|---|
| PWA-001 | Debe contar con Web App Manifest válido. | MUST |
| PWA-002 | Debe contar con iconos adecuados. | MUST |
| PWA-003 | Debe poder instalarse en navegadores/dispositivos compatibles. | MUST |
| PWA-004 | Debe contar con estrategia de caché para recursos estáticos. | SHOULD |
| PWA-005 | Debe comunicar que no hay conexión cuando aplique. | MUST |
| PWA-006 | No debe permitir confirmar una reserva offline. | MUST |
| UX-001 | El diseño debe ser mobile-first. | MUST |
| UX-002 | Formularios, calendario y botones deben ser utilizables en pantallas pequeñas. | MUST |
| UX-003 | No debe existir scroll horizontal accidental en viewports soportados. | MUST |
| UX-004 | Debe respetar contraste, foco visible y navegación por teclado. | SHOULD |

## 5. Seguridad y calidad

| ID | Requisito | Prioridad |
|---|---|---|
| SEC-001 | Las credenciales y secretos privados no deben exponerse al cliente. | MUST |
| SEC-002 | Las reglas de autorización deben validarse en servidor y base de datos. | MUST |
| SEC-003 | Las tablas privadas deben tener políticas de acceso apropiadas (RLS si se usa Supabase). | MUST |
| SEC-004 | Los datos de entrada deben validarse en servidor. | MUST |
| SEC-005 | El sistema debe evitar que un cliente consulte o modifique datos privados de otros clientes. | MUST |
| QA-001 | Los flujos críticos deben contar con pruebas automatizadas. | MUST |
| QA-002 | Deben generarse reportes de pruebas. | SHOULD |
| QA-003 | Debe existir pipeline CI para lint, typecheck y pruebas. | SHOULD |

## 6. Datos mínimos a solicitar al cliente
- Nombre comercial, logo y lineamientos de marca.
- Servicios, descripciones, precios y duración.
- Barberos, perfiles y horarios individuales.
- Horario general y días de cierre.
- Dirección, teléfono, WhatsApp y redes.
- Fotografías autorizadas.
- Política de cancelación y tolerancia de retraso.
- Anticipación mínima/máxima para reservar.
- Confirmación automática o aprobación manual.
- Persona responsable de administrar el sistema.
