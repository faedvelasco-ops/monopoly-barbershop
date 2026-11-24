-- Fixes from the Sprint 0–3 audit.
--
-- DC-01  An anonymous booking could overwrite an existing customer's name and
--        email just by reusing their phone, rewriting the name shown on all
--        their past appointments.
--        → Appointments now keep a snapshot of the name/email entered for that
--          booking, and create_booking never updates an existing customer.
--
-- DC-02  An admin could mark a future appointment as completed; completed
--        appointments did not occupy their slot, so it could be booked twice.
--        → Completing is only allowed once the appointment has started, and
--          completed appointments keep occupying their time (constraint and
--          availability). Cancelled appointments still free the slot (TC-018).

-- ---------------------------------------------------------------------------
-- DC-01 · per-appointment customer snapshot
-- ---------------------------------------------------------------------------
alter table public.appointments
  add column customer_name text,
  add column customer_email text;

-- Backfill from the current customer row. Names already overwritten before
-- this migration cannot be recovered; from now on each booking keeps its own.
update public.appointments a
   set customer_name = c.full_name,
       customer_email = c.email
  from public.customers c
 where c.id = a.customer_id;

alter table public.appointments
  alter column customer_name set not null,
  add constraint appointments_customer_name_length check (length(customer_name) between 2 and 100),
  add constraint appointments_customer_email_format check (customer_email is null or customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

comment on column public.appointments.customer_name is 'Name entered for this booking (snapshot). customers.full_name is only the first name registered for the phone and is never overwritten by anonymous bookings.';
comment on column public.appointments.customer_email is 'Email entered for this booking (snapshot), optional.';

-- Same signature: CREATE OR REPLACE keeps the existing grants (service_role only).
create or replace function public.create_booking(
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

  -- DC-01: the phone identifies the customer; an anonymous booking never
  -- modifies an existing customer. Insert if new, otherwise reuse as is.
  insert into public.customers (full_name, phone, email)
  values (p_customer_name, p_customer_phone, nullif(p_customer_email, ''))
  on conflict (phone) do nothing
  returning id into v_customer_id;
  if v_customer_id is null then
    -- Read committed: this statement sees a row committed by a concurrent booking.
    select c.id into v_customer_id from public.customers c where c.phone = p_customer_phone;
  end if;

  foreach v_barber in array p_barber_ids loop
    if not exists (select 1 from public.barbers where id = v_barber and active) then
      continue;
    end if;
    begin
      insert into public.appointments (
        barber_id, service_id, customer_id, customer_name, customer_email,
        starts_at, ends_at, blocked_until,
        status, service_name, price_cents, idempotency_key
      ) values (
        v_barber, v_service.id, v_customer_id, p_customer_name, nullif(p_customer_email, ''),
        p_starts_at, v_ends, v_ends + make_interval(mins => v_settings.buffer_minutes),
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

-- ---------------------------------------------------------------------------
-- DC-02 · completed appointments keep occupying their slot
-- ---------------------------------------------------------------------------
-- Fails if existing data already has a completed appointment overlapping an
-- active one for the same barber (the double booking this fixes); such rows
-- must be resolved by hand before applying.
alter table public.appointments drop constraint appointments_no_overlap;
alter table public.appointments add constraint appointments_no_overlap exclude using gist (
  barber_id with =,
  tstzrange(starts_at, blocked_until, '[)') with &&
) where (status in ('pending', 'confirmed', 'completed'));

create or replace function public.get_busy_intervals(p_barber_ids uuid[], p_from timestamptz, p_to timestamptz)
returns table (barber_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable set search_path = '' as $$
  select a.barber_id, a.starts_at, a.ends_at
  from public.appointments a
  where a.barber_id = any (p_barber_ids)
    and a.status in ('pending', 'confirmed', 'completed')
    and tstzrange(a.starts_at, a.blocked_until, '[)') && tstzrange(p_from, p_to, '[)')
  union all
  select b, s.starts_at, s.ends_at
  from public.schedule_blocks s
  cross join lateral unnest(case when s.barber_id is null then p_barber_ids else array[s.barber_id] end) as b
  where (s.barber_id is null or s.barber_id = any (p_barber_ids))
    and tstzrange(s.starts_at, s.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
$$;

-- ---------------------------------------------------------------------------
-- DC-02 · an appointment can only be completed once it has started
-- ---------------------------------------------------------------------------
-- Allowed transitions (unchanged except for the time rule):
--   pending   → confirmed | cancelled
--   confirmed → completed (only when now() >= starts_at) | cancelled
-- Mirrored by allowedNextStatuses() in src/features/admin/status.ts.
create or replace function public.admin_set_appointment_status(p_appointment_id uuid, p_status public.appointment_status)
returns table (id uuid, status public.appointment_status, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_current public.appointment_status;
  v_starts_at timestamptz;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select a.status, a.starts_at into v_current, v_starts_at
    from public.appointments a where a.id = p_appointment_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not (
    (v_current = 'pending' and p_status in ('confirmed', 'cancelled')) or
    (v_current = 'confirmed' and p_status in ('completed', 'cancelled'))
  ) then
    raise exception 'invalid_transition' using errcode = 'P0001',
      detail = format('%s → %s', v_current, p_status);
  end if;

  if p_status = 'completed' and now() < v_starts_at then
    raise exception 'too_early' using errcode = 'P0001',
      detail = 'An appointment can only be completed once it has started.';
  end if;

  update public.appointments a set status = p_status where a.id = p_appointment_id;

  insert into public.appointment_events (appointment_id, actor_id, event_type, new_values)
  values (p_appointment_id, auth.uid(), 'status_changed',
          jsonb_build_object('from', v_current, 'to', p_status));

  return query select a.id, a.status, a.updated_at from public.appointments a where a.id = p_appointment_id;
end;
$$;
