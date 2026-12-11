-- Two-step sign-in for staff. When the switch is on, super admin, college admin and event organizer
-- powers only work for a session that completed an authenticator-app code (JWT assurance level aal2).
-- The switch starts off so existing staff can enrol first; it can only be turned on from an aal2 session.

alter table public.platform_settings drop constraint platform_settings_key_check;
alter table public.platform_settings add constraint platform_settings_key_check check (key in ('maintenance', 'flags', 'security'));
insert into public.platform_settings (key, value) values ('security', '{"require_staff_mfa": false}');

create or replace function public.staff_mfa_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select not coalesce((select (value ->> 'require_staff_mfa')::boolean from public.platform_settings where key = 'security'), false)
      or coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;
grant execute on function public.staff_mfa_ok() to anon, authenticated, service_role;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false) and public.staff_mfa_ok()
$$;

create or replace function public.is_college_admin(p_college uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'college_admin' and college_id = p_college
  ) and public.staff_mfa_ok()
$$;

create or replace function public.is_event_organizer(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.event_organizers where event_id = p_event and user_id = auth.uid()) and public.staff_mfa_ok()
$$;

create or replace function public.is_event_owner(p_event uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_organizers where event_id = p_event and user_id = auth.uid() and is_owner
  ) and public.staff_mfa_ok()
$$;

-- What the app needs to know: is the rule on?
create or replace function public.platform_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'maintenance', (select (value ->> 'on')::boolean from public.platform_settings where key = 'maintenance'),
    'maintenance_message', (select value ->> 'message' from public.platform_settings where key = 'maintenance'),
    'flags', (select value from public.platform_settings where key = 'flags'),
    'require_staff_mfa', coalesce((select (value ->> 'require_staff_mfa')::boolean from public.platform_settings where key = 'security'), false));
$$;

-- Super admins turn the rule on or off. Turning it on needs your own session to have passed the code,
-- so you cannot lock yourself out.
create or replace function public.admin_set_staff_mfa(p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false) is not true then
    raise exception 'Super admins only' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Confirm your authenticator code first' using errcode = '42501';
  end if;
  update public.platform_settings set value = jsonb_build_object('require_staff_mfa', p_on), updated_by = auth.uid(), updated_at = now() where key = 'security';
  perform public.log_action('platform.staff_mfa', 'platform', 'security', null, jsonb_build_object('on', p_on));
end $$;
revoke execute on function public.admin_set_staff_mfa(boolean) from public, anon;
grant execute on function public.admin_set_staff_mfa(boolean) to authenticated;
