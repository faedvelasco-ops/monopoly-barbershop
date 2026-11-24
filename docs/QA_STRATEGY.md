# Estrategia de QA y Automatización

## 1. Objetivo
Validar que la web, las reservaciones, el panel administrativo y la PWA cumplan los requisitos funcionales, de seguridad básica y experiencia responsive. Construir un framework Playwright reutilizable como evidencia de competencias QA Automation.

## 2. Enfoque por capas
### Pruebas unitarias
Validar funciones puras: cálculo de intervalos, generación de slots, validaciones y reglas de negocio.

### Pruebas API/integración
Validar disponibilidad, creación de citas, conflictos, autenticación y permisos directamente contra endpoints/servicios.

### Pruebas E2E
Validar recorridos de usuario desde el navegador: consultar servicios, reservar y administrar citas.

### Pruebas no funcionales
Responsive, accesibilidad básica, PWA, rendimiento básico y seguridad de autorización.

No intentar cubrir toda la lógica mediante E2E: son más lentas y frágiles que las pruebas de capas inferiores.

## 3. Prioridades
- P0 Crítica: integridad de agenda, doble reserva, acceso no autorizado, creación/cancelación.
- P1 Alta: flujo completo de reserva, formularios, administración, responsive móvil.
- P2 Media: navegación, catálogo, galería, PWA e instalación.
- P3 Baja: detalles visuales menores y contenido secundario.

## 4. Cobertura inicial
Objetivo inicial: 20 escenarios E2E en `TEST_CASES.md`. Se ampliará después de estabilizar el MVP.

Distribución:
- Navegación/responsive: 3.
- Servicios/barberos: 3.
- Reservaciones: 8.
- Administración: 4.
- PWA: 2.

Complementar con pruebas API y unitarias para reglas de disponibilidad y concurrencia.

## 5. Diseño del framework
- Playwright Test + TypeScript.
- Page Object Model solo donde aporte claridad.
- Fixtures para contexto, autenticación y datos.
- Test data builders para clientes/citas únicos.
- Tags: `@smoke`, `@catalog`, `@booking`, `@admin`, `@pwa`, `@a11y`, `@regression`.
- Accesibilidad automática con `@axe-core/playwright` (WCAG 2.1 A/AA) en 360 px y 1440 px.
- Proyectos de navegador: Chromium inicialmente; Firefox/WebKit para smoke y flujos críticos después.
- Reportes HTML, screenshots y traces al fallar.

## 6. Buenas prácticas
- Preferir `getByRole`, `getByLabel`, `getByPlaceholder` y `getByText`.
- Usar `data-testid` para elementos sin nombre accesible estable.
- No usar `waitForTimeout` como sincronización.
- Esperar respuestas/estados observables.
- Evitar dependencias entre pruebas.
- Crear datos únicos por test.
- Limpiar datos después de cada prueba o usar fixtures/seed controlados.
- No usar datos reales de clientes.
- No correr pruebas destructivas contra producción.
- Guardar credenciales CI como secrets.

## 7. Pruebas de concurrencia
La doble reserva no se demuestra adecuadamente con dos pruebas UI secuenciales. Preparar una prueba de integración/API que envíe dos solicitudes concurrentes para el mismo barbero e intervalo:
- una debe ser aceptada;
- la otra debe rechazarse con respuesta controlada;
- la base de datos debe contener una sola cita activa para ese intervalo.

La garantía debe estar en la base de datos o en una transacción segura del servidor.

## 8. Responsive
Validar al menos:
- móvil pequeño: 360x800.
- móvil común: 390x844.
- tablet: 768x1024.
- escritorio: 1440x900.

Revisar:
- overflow horizontal;
- navegación;
- tarjetas y galerías;
- calendario y selección de horarios;
- formularios;
- panel administrativo;
- targets táctiles.

## 9. PWA
Validar:
- manifest accesible y campos requeridos;
- iconos;
- service worker registrado;
- instalación/criterios de instalación donde el navegador lo permita;
- fallback offline;
- no se puede completar reserva sin conexión;
- no se cachean indebidamente datos privados.

La instalación automatizada puede variar por navegador. Combinar pruebas automatizadas de manifest/service worker con verificación manual en dispositivos reales.

## 10. CI recomendado
En pull request:
1. instalar dependencias;
2. lint;
3. typecheck;
4. pruebas unitarias/API;
5. E2E smoke en Chromium;
6. publicar reporte como artefacto.

En nightly o ejecución programada:
- suite de regresión;
- navegadores adicionales;
- responsive;
- reporte y traces.

## 11. Criterios de salida QA
- Todos los P0 aprobados.
- No existen defectos abiertos bloqueantes o críticos.
- Suite smoke estable.
- Reporte generado.
- Evidencia de responsive.
- PWA revisada.
- Riesgos conocidos documentados.
