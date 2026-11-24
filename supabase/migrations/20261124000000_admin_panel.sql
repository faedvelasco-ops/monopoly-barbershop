-- Admin panel: staff profiles, admin-only read access and audited status changes.
-- Authorization lives here (RLS + definer functions); hiding buttons in the UI
-- is never the guard (CLAUDE.md, SEC-002).

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null check (role in ('admin')), -- 'barber' may be added later (OPEN_QUESTIONS #15)
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
alter table public.profiles enable row level security;

-- Definer so policies can call it without recursive RLS on profiles.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and active
  );
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

create policy "users read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Admin read access (rows only visible when is_admin())
-- ---------------------------------------------------------------------------
grant select on public.profiles, public.appointments, public.customers, public.appointment_events,
  public.schedule_blocks, public.booking_settings to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create policy "admins read appointments" on public.appointments
  for select to authenticated using ((select public.is_admin()));
create policy "admins read customers" on public.customers
  for select to authenticated using ((select public.is_admin()));
create policy "admins read appointment events" on public.appointment_events
  for select to authenticated using ((select public.is_admin()));
create policy "admins read schedule blocks" on public.schedule_blocks
  for select to authenticated using ((select public.is_admin()));
create policy "admins read booking settings" on public.booking_settings
  for select to authenticated using ((select public.is_admin()));
-- Admins also see inactive catalog rows (public policies only expose active ones).
create policy "admins read all services" on public.services
  for select to authenticated using ((select public.is_admin()));
create policy "admins read all barbers" on public.barbers
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Status changes: the only write path for admins
-- ---------------------------------------------------------------------------
-- Allowed transitions. Terminal states never reopen: reviving a cancelled
-- appointment could collide with a booking made after it freed the slot.
--   pending   → confirmed | cancelled
--   confirmed → completed | cancelled
create function public.admin_set_appointment_status(p_appointment_id uuid, p_status public.appointment_status)
returns table (id uuid, status public.appointment_status, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_current public.appointment_status;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select a.status into v_current from public.appointments a where a.id = p_appointment_id for update;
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

  update public.appointments a set status = p_status where a.id = p_appointment_id;

  insert into public.appointment_events (appointment_id, actor_id, event_type, new_values)
  values (p_appointment_id, auth.uid(), 'status_changed',
          jsonb_build_object('from', v_current, 'to', p_status));

  return query select a.id, a.status, a.updated_at from public.appointments a where a.id = p_appointment_id;
end;
$$;
revoke execute on function public.admin_set_appointment_status(uuid, public.appointment_status) from public, anon;
grant execute on function public.admin_set_appointment_status(uuid, public.appointment_status) to authenticated;
