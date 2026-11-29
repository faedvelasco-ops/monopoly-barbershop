-- PLACEHOLDER seed — fictitious data for local development and tests.
-- Replace with client-supplied data before production (OPEN_QUESTIONS #3–5, #21).
-- Tests rely on these slugs; keep them stable or update tests/support/seed.ts.

insert into public.services (slug, name, description, price_cents, duration_minutes, active, featured, sort_order) values
  ('corte-clasico',   'Corte clásico',     'Corte a tijera y máquina con acabado a navaja en nuca y patillas.', 25000, 45, true,  true,  10),
  ('fade',            'Fade de precisión', 'Degradado a medida, del bajo al alto, con definición de contornos.', 28000, 45, true,  true,  20),
  ('barba',           'Arreglo de barba',  'Perfilado, rebaje y toalla caliente con aceites para barba.',        18000, 30, true,  false, 30),
  ('corte-y-barba',   'Corte + barba',     'El servicio completo: corte a elección y arreglo de barba.',         40000, 75, true,  true,  40),
  ('afeitado-navaja', 'Afeitado a navaja', 'Afeitado tradicional con toallas calientes y bálsamo calmante.',      22000, 40, true,  false, 50),
  ('corte-infantil',  'Corte infantil',    'Para menores de 12 años, con paciencia y buen ambiente.',            18000, 30, true,  false, 60),
  ('servicio-inactivo','Servicio inactivo','Ejemplo de servicio desactivado: nunca debe mostrarse.',             10000, 30, false, false, 99);

insert into public.barbers (slug, display_name, role_title, bio, specialties, active, sort_order) values
  ('barbero-a', 'Barbero A', 'Barbero principal',     'Perfil de ejemplo. Aquí irá una breve presentación del barbero.', '{Clásicos,Navaja}',        true,  10),
  ('barbero-b', 'Barbero B', 'Especialista en fades', 'Perfil de ejemplo. Aquí irá una breve presentación del barbero.', '{Fades,Diseños}',          true,  20),
  ('barbero-c', 'Barbero C', 'Barba y afeitado',      'Perfil de ejemplo. Aquí irá una breve presentación del barbero.', '{Barba,"Toalla caliente"}', true,  30),
  ('barbero-inactivo', 'Barbero inactivo', 'No publicado', 'Ejemplo de perfil desactivado: nunca debe mostrarse.', '{}', false, 99);

-- Business-wide hours, confirmed by the client (29/11/2026): every day 08:00–22:00.
-- Must not close after 22:00 on Sunday: 22:00–23:59 is reserved for "any barber"
-- tests (DC-14, tests/support/fixtures.ts ANY_BARBER_WINDOW).
insert into public.opening_hours (barber_id, weekday, opens_at, closes_at)
select null::uuid, d, time '08:00', time '22:00' from generate_series(0, 6) as d;
