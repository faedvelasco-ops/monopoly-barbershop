# Proyecto Barbería — documentación inicial

## Objetivo
Construir una web comercial premium, responsive e instalable como PWA para una barbería, con reservaciones en línea y un panel administrativo. El mismo producto servirá como proyecto demostrable de QA Automation con Playwright.

## Documentos
- `../CLAUDE.md` (raíz del repo): instrucciones para Claude Code/Claude.
- `PROJECT_BRIEF.md`: visión, objetivos, alcance y entregables.
- `REQUIREMENTS.md`: requisitos funcionales y no funcionales.
- `ARCHITECTURE.md`: arquitectura propuesta, componentes y datos.
- `QA_STRATEGY.md`: estrategia de calidad y automatización.
- `TEST_CASES.md`: catálogo inicial de escenarios de prueba.
- `ROADMAP.md`: fases de trabajo y criterios de salida.
- `OPEN_QUESTIONS.md`: decisiones y datos pendientes del cliente.
- `DECISIONS.md`: registro de decisiones provisionales y aceptadas.
- `HALLAZGOS.md`: registro de defectos y riesgos (auditorías y pruebas) con evidencia y estado.

## Estado
Estos documentos son una **base inicial de trabajo**, no sustituyen la validación de requisitos con el cliente. Todo lo marcado como `PENDIENTE` debe confirmarse antes de implementarse como regla definitiva.

## Stack propuesto
- Next.js + TypeScript
- Tailwind CSS
- Supabase (PostgreSQL y Auth; Storage si se necesita)
- Playwright + TypeScript
- GitHub Actions

El stack es una propuesta, no una restricción contractual. Antes de crear el proyecto, revisar el repositorio existente y confirmar si el cliente tiene preferencias de hosting, dominio o tecnología.

## Principios
1. Priorizar un MVP útil y entregable pronto.
2. Mobile-first: la experiencia móvil es prioritaria.
3. No confirmar citas únicamente desde el frontend.
4. El backend/base de datos debe impedir conflictos de agenda.
5. No introducir pagos, inventario u otras funciones fuera del MVP sin aprobación.
6. No inventar datos comerciales: precios, horarios, nombres, dirección y políticas deben venir del cliente.
