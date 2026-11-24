# Project Brief — Plataforma Web para Barbería

## 1. Resumen
Renovar la presencia digital de una barbería mediante una web comercial de aspecto premium, limpia y responsive. El sitio debe permitir a los clientes consultar servicios y barberos, revisar información del negocio y reservar citas en línea. El negocio contará con un panel administrativo para gestionar la agenda.

La solución debe poder instalarse como PWA en dispositivos compatibles.

## 2. Contexto del encargo
El cliente indicó:
- Reservaciones: dentro de la página, mediante calendario y horarios.
- Administración: sí, necesita panel para administrar citas.
- Diseño: una versión más moderna y premium, más limpia.
- Prioridad: que sea especialmente responsive.
- PWA: se busca que pueda instalarse como aplicación web.
- Entrega: lo antes posible.

Referencia de experiencia: https://ar-barberia.com/servicios
La referencia orienta el tipo de sitio, no autoriza copiar su contenido o identidad.

## 3. Objetivos del producto
1. Mejorar la percepción visual y profesional de la barbería.
2. Facilitar que un cliente encuentre un servicio y reserve una cita.
3. Reducir errores de agenda y reservaciones duplicadas.
4. Dar al personal una herramienta sencilla para administrar citas.
5. Ofrecer una experiencia móvil rápida y usable.
6. Construir una base técnica mantenible y comprobable.

## 4. Usuarios
### Visitante/cliente
Consulta el sitio, servicios, barberos y disponibilidad; registra una cita.

### Administrador
Accede al panel privado y administra citas. La administración de servicios, barberos y horarios queda dentro del MVP si el tiempo y la confirmación del cliente lo permiten.

### Barbero (opcional / por confirmar)
Podría consultar su propia agenda, pero no se asume que necesitará una cuenta individual en la primera versión.

## 5. Alcance MVP
### Público
- Inicio.
- Servicios y precios.
- Barberos/perfiles (si el cliente proporciona datos).
- Galería/portafolio (si proporciona fotografías).
- Información de contacto, ubicación y horarios.
- Flujo de reservación.

### Reservaciones
- Selección de servicio.
- Selección de barbero o modalidad “cualquier barbero”, si el negocio lo desea.
- Selección de fecha.
- Consulta de horarios disponibles.
- Captura de datos del cliente.
- Confirmación y resumen de la cita.
- Prevención de conflictos de agenda en backend.

### Administración
- Inicio de sesión.
- Vista de agenda/listado de citas.
- Consulta de detalle.
- Cambio de estado.
- Cancelación.
- Reprogramación, si se confirma como requisito.
- Gestión de horarios, servicios y barberos: alcance sujeto a priorización.

### PWA
- Web App Manifest.
- Iconos y metadatos.
- Instalación en dispositivos compatibles.
- Service Worker y caché prudente de recursos estáticos.
- Pantalla o mensaje offline.
- No se confirma una reservación sin conexión.

## 6. Fuera de alcance inicial
Salvo aprobación expresa:
- Pagos en línea.
- Inventario y punto de venta.
- Membresías, puntos o fidelización.
- Nómina.
- Chat en vivo.
- Aplicaciones nativas iOS/Android.
- Notificaciones SMS/WhatsApp automatizadas con proveedor externo.
- Analítica avanzada.
- Multi-sucursal.

## 7. Indicadores de éxito
- Un usuario puede completar una reservación desde móvil.
- El backend rechaza dos citas incompatibles para el mismo barbero.
- El administrador puede consultar y gestionar la agenda.
- La web funciona en tamaños móviles, tablet y escritorio.
- La PWA cumple criterios básicos de instalación y experiencia offline.
- Los flujos críticos cuentan con pruebas automatizadas y evidencia de ejecución.

## 8. Restricciones y supuestos
- La fecha exacta de entrega no está definida; se solicita rapidez.
- No se han proporcionado aún precios, horarios, servicios, datos de barberos, dirección, políticas ni recursos gráficos.
- La zona horaria del negocio está pendiente de confirmación.
- La disponibilidad real dependerá de reglas de duración, descansos, buffers y horarios que debe proporcionar el cliente.
- El stack tecnológico propuesto debe confirmarse según hosting, dominio y experiencia del equipo.
