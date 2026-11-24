-- DC-13 · Deadlocks between simultaneous bookings of the same slot.
--
-- Concurrent INSERTs that conflict on appointments_no_overlap each wait for
-- another's *uncommitted* row while checking the exclusion constraint. When
-- two of them wait for each other, PostgreSQL aborts one with 40P01
-- (deadlock_detected) after deadlock_timeout. Integrity always held, but the
-- losers got an unexpected error (HTTP 500) instead of 'slot_taken' (409).
-- Measured before this change: 16/50 runs of T-01 (8 sessions) ended in 40P01.
--
-- Fix: before trying any candidate, serialize on a transaction-scoped advisory
-- lock per barber. Waiters queue on the lock instead of on each other's rows;
-- when one gets its turn the winner's row is already committed, so the
-- exclusion check fails immediately and the existing exclusion_violation
-- branch returns 'slot_taken'. No new error is caught or translated.
--
-- Locking rules (deadlock-free by construction):
--   * Key per barber: hashtextextended('booking:barber:' || barber_id, 0).
--     Deterministic in the cluster; the prefix namespaces it. A collision
--     only adds serialization, never a wrong result.
--   * All candidate locks are taken up front, in ascending key order, so
--     every transaction acquires them in the same global order.
--   * Taken after the customers upsert: a lock holder never waits on a
--     customers row afterwards, so no mixed advisory/row-lock cycle.
--   * pg_advisory_xact_lock: released at commit/rollback (safe with
--     transaction-mode pooling).
-- Advisory locks are cooperative: a direct INSERT into appointments skips
-- them; the exclusion constraint still guarantees integrity in that case.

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
  v_lock_key bigint;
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

  -- DC-13: serialize per barber, all candidates, in ascending key order.
  for v_lock_key in
    select distinct hashtextextended('booking:barber:' || b::text, 0)
    from unnest(p_barber_ids) as b
    order by 1
  loop
    perform pg_advisory_xact_lock(v_lock_key);
  end loop;

  -- Unchanged: try candidates in the caller's preference order.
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
