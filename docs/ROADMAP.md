# Roadmap de implementación

## Principio
Entregar valor pronto mediante incrementos verticales. No esperar a que todo el producto esté terminado para validar. Los tiempos son orientativos y dependen de disponibilidad de contenido, decisiones del cliente y complejidad real.

## Fase 0 — Alineación y setup
- Confirmar datos del negocio y reglas de agenda.
- Revisar hosting/dominio y repositorio existente.
- Crear estructura de proyecto.
- Configurar variables de entorno.
- Definir tokens visuales y componentes base.
- Crear staging y base de datos de desarrollo.

**Salida:** decisiones críticas registradas y proyecto ejecutable.

## Fase 1 — Experiencia visual pública
- Implementar navegación y layout.
- Home premium.
- Servicios.
- Barberos/galería con placeholders hasta recibir assets.
- Contacto/ubicación.
- Responsive mobile-first.
- Primeros smoke tests Playwright.

**Salida:** sitio navegable y presentable en móvil/escritorio.

## Fase 2 — Reservaciones
- Modelo de datos y migraciones.
- Horarios y reglas de disponibilidad.
- API/servicio de slots.
- Formulario de reserva.
- Confirmación.
- Validación de conflictos en backend/DB.
- Pruebas unitarias/API y E2E críticas.

**Salida:** flujo real de reservación validado.

## Fase 3 — Panel administrativo
- Autenticación y autorización.
- Vista de agenda.
- Detalle de cita.
- Cambios de estado y cancelación.
- Reprogramación si está confirmada.
- Pruebas de roles y regresión.

**Salida:** administración operativa de citas.

## Fase 4 — PWA, estabilización y entrega
- Manifest, iconos y service worker.
- Offline fallback.
- Validación responsive y accesibilidad.
- Regresión en navegadores objetivo.
- Pipeline GitHub Actions.
- Documentación de despliegue y operación.
- Capacitación breve al administrador.

**Salida:** versión candidata a producción.

## Orden de prioridad si el tiempo es muy limitado
1. Sitio responsive y presentación.
2. Reservación confiable.
3. Administración básica de agenda.
4. PWA instalable y offline informativo.
5. Mejoras y automatización extendida.

No sacrificar seguridad ni integridad de agenda para acelerar.

## Definición de terminado por funcionalidad
- Requisito/criterio de aceptación documentado.
- Implementación terminada.
- Estados de loading/error/empty contemplados.
- Validación servidor cuando corresponda.
- Prueba adecuada (unit/API/E2E).
- Responsive revisado.
- Código revisado y checks ejecutados.
- Documentación actualizada.
