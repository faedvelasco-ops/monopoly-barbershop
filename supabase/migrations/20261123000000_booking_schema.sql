-- Booking schema: catalog, schedules, customers and appointments.
-- Integrity guarantees live here, not in the app (ARCHITECTURE.md §5, CLAUDE.md):
--   * no two active appointments of one barber overlap  → exclusion constraint
--   * a retried submission never creates a second row   → unique idempotency_key
--   * the public cannot read personal data               → RLS + no public policies

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Settings (single row)
-- ---------------------------------------------------------------------------
create table public.booking_settings (
  id boolean primary key default true check (id),
  time_zone text not null default 'America/Mexico_City',
  slot_step_minutes int not null default 15 check (slot_step_minutes between 5 and 120),
  buffer_minutes int not null default 0 check (buffer_minutes between 0 and 120),
  min_advance_minutes int not null default 120 check (min_advance_minutes >= 0),
  max_advance_days int not null default 30 check (max_advance_days between 1 and 365),
  auto_confirm boolean not null default true,
  allow_any_barber boolean not null default true,
  updated_at timestamptz not null default now()
);
comment on table public.booking_settings is 'Single-row booking rules. Defaults are PROVISIONAL (docs/DECISIONS.md D-001..D-008).';

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  description text not null default '',
  price_cents int not null check (price_cents >= 0),
  duration_minutes int not null check (duration_minutes between 5 and 480),
  active boolean not null default true,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (length(display_name) between 1 and 80),
  role_title text not null default '',
  bio text not null default '',
  specialties text[] not null default '{}',
  photo_path text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Schedules
-- ---------------------------------------------------------------------------
-- barber_id null = business-wide hours. A barber with at least one row of
-- their own uses only those rows (OPEN_QUESTIONS #5).
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  check (closes_at > opens_at)
);
create index opening_hours_barber_idx on public.opening_hours (barber_id, weekday);

-- Time off, holidays, closures. barber_id null = whole shop.
create table public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index schedule_blocks_range_idx on public.schedule_blocks using gist (tstzrange(starts_at, ends_at, '[)'));

-- ---------------------------------------------------------------------------
-- Customers & appointments
-- ---------------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(full_name) between 2 and 100),
  phone text not null unique check (phone ~ '^\+[1-9][0-9]{7,14}$'), -- E.164
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.appointment_status as enum ('pending', 'confirmed', 'cancelled', 'completed');

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id),
  service_id uuid not null references public.services (id),
  customer_id uuid not null references public.customers (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- ends_at + buffer at booking time. The exclusion constraint uses this so the
  -- gap between two appointments is never smaller than the configured buffer.
  blocked_until timestamptz not null,
  status public.appointment_status not null,
  -- Snapshot of what was booked, so later catalog edits don't rewrite history.
  service_name text not null,
  price_cents int not null,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (blocked_until >= ends_at),
  constraint appointments_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(starts_at, blocked_until, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_customer_idx on public.appointments (customer_id);

create table public.appointment_events (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  actor_id uuid,
  event_type text not null,
  new_values jsonb,
  created_at timestamptz not null default now()
);
create index appointment_events_appointment_idx on public.appointment_events (appointment_id);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger services_touch before update on public.services for each row execute function public.touch_updated_at();
create trigger barbers_touch before update on public.barbers for each row execute function public.touch_updated_at();
create trigger customers_touch before update on public.customers for each row execute function public.touch_updated_at();
create trigger appointments_touch before update on public.appointments for each row execute function public.touch_updated_at();
create trigger booking_settings_touch before update on public.booking_settings for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.booking_settings enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.opening_hours enable row level security;
alter table public.schedule_blocks enable row level security;
alter table public.customers enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_events enable row level security;

-- Public (anon + authenticated) may read only what the marketing site shows.
create policy "public reads active services" on public.services
  for select to anon, authenticated using (active);
create policy "public reads active barbers" on public.barbers
  for select to anon, authenticated using (active);
create policy "public reads opening hours" on public.opening_hours
  for select to anon, authenticated using (true);

-- customers, appointments, appointment_events, schedule_blocks and
-- booking_settings have no public policies: only the server (service_role)
-- reaches them. Admin policies arrive in Sprint 3.

-- Explicit least-privilege grants (new Supabase projects grant nothing by
-- default). RLS still filters rows on top of these.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.services, public.barbers, public.opening_hours to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Booking functions (server-only)
-- ---------------------------------------------------------------------------

-- Busy intervals without any personal data, for availability.
-- Returns the real ends_at (not blocked_until): the availability engine adds
-- the current buffer itself, on both sides.
create function public.get_busy_intervals(p_barber_ids uuid[], p_from timestamptz, p_to timestamptz)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable set search_path = '' as $$
  select a.barber_id, a.starts_at, a.ends_at
  from public.appointments a
  where a.barber_id = any (p_barber_ids)
    and a.status in ('pending', 'confirmed')
    and tstzrange(a.starts_at, a.blocked_until, '[)') && tstzrange(p_from, p_to, '[)')
  union all
  select b, s.starts_at, s.ends_at
  from public.schedule_blocks s
  cross join lateral unnest(case when s.barber_id is null then p_barber_ids else array[s.barber_id] end) as b
  where (s.barber_id is null or s.barber_id = any (p_barber_ids))
    and tstzrange(s.starts_at, s.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
$$;

-- Creates an appointment atomically.
--   * p_barber_ids: candidates in preference order (one for a chosen barber,
--     several for "any barber"). The first one the exclusion constraint
--     accepts wins.
--   * Idempotent on p_idempotency_key: a retry returns the original row.
-- Opening-hours rules are validated by the caller (route handler) with the
-- shared availability engine; this function guarantees what must be atomic.
create function public.create_booking(
  p_service_id uuid,
  p_barber_ids uuid[],
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_idempotency_key uuid
)
returns table (appointment_id uuid, barber_id uuid, starts_at timestamptz, ends_at timestamptz, status public.appointment_status, created boolean)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare
  v_service public.services%rowtype;
  v_settings public.booking_settings%rowtype;
  v_customer_id uuid;
  v_barber uuid;
  v_ends timestamptz;
  v_status public.appointment_status;
  v_id uuid;
begin
  -- Idempotent replay.
  return query
    select a.id, a.barber_id, a.starts_at, a.ends_at, a.status, false
    from public.appointments a where a.idempotency_key = p_idempotency_key;
  if found then return; end if;

  select * into v_service from public.services where id = p_service_id and active;
  if not found then
    raise exception 'service_unavailable' using errcode = 'P0001';
  end if;

  select * into v_settings from public.booking_settings where id;
  if p_starts_at < now() + make_interval(mins => v_settings.min_advance_minutes) then
    raise exception 'too_soon' using errcode = 'P0001';
  end if;

  v_ends := p_starts_at + make_interval(mins => v_service.duration_minutes);
  v_status := case when v_settings.auto_confirm then 'confirmed' else 'pending' end;

  insert into public.customers (full_name, phone, email)
  values (p_customer_name, p_customer_phone, nullif(p_customer_email, ''))
  on conflict (phone) do update
    set full_name = excluded.full_name,
        email = coalesce(excluded.email, public.customers.email)
  returning id into v_customer_id;

  foreach v_barber in array p_barber_ids loop
    if not exists (select 1 from public.barbers where id = v_barber and active) then
      continue;
    end if;
    begin
      insert into public.appointments (
        barber_id, service_id, customer_id, starts_at, ends_at, blocked_until,
        status, service_name, price_cents, idempotency_key
      ) values (
        v_barber, v_service.id, v_customer_id, p_starts_at, v_ends,
        v_ends + make_interval(mins => v_settings.buffer_minutes),
        v_status, v_service.name, v_service.price_cents, p_idempotency_key
      )
      returning id into v_id;

      insert into public.appointment_events (appointment_id, event_type, new_values)
      values (v_id, 'created', jsonb_build_object('status', v_status, 'starts_at', p_starts_at, 'barber_id', v_barber));

      return query select v_id, v_barber, p_starts_at, v_ends, v_status, true;
      return;
    exception
      when exclusion_violation then
        continue; -- slot taken for this barber; try the next candidate
      when unique_violation then
        -- A concurrent retry with the same idempotency key won the race.
        return query
          select a.id, a.barber_id, a.starts_at, a.ends_at, a.status, false
          from public.appointments a where a.idempotency_key = p_idempotency_key;
        return;
    end;
  end loop;

  raise exception 'slot_taken' using errcode = 'P0001';
end;
$$;

-- Only the server (service_role) may call booking functions. Calling them
-- straight from PostgREST with the public key would skip request validation.
revoke execute on function public.create_booking(uuid, uuid[], timestamptz, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.get_busy_intervals(uuid[], timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.create_booking(uuid, uuid[], timestamptz, text, text, text, uuid) to service_role;
grant execute on function public.get_busy_intervals(uuid[], timestamptz, timestamptz) to service_role;

insert into public.booking_settings default values;
