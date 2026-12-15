-- An organizer who sets a registration closing time on an event that has already started means it: students can
-- still register until that time. Without a future closing time, an event in progress stays closed to new entries.

create or replace function public.assert_registration_open(p_event uuid)
returns public.events language plpgsql stable security definer set search_path = '' as $$
declare
  ev public.events;
begin
  select * into ev from public.events where id = p_event;
  if not found or not public.can_view_event(p_event) then
    raise exception 'Event not found' using errcode = 'P0002';
  end if;
  if not (ev.status = 'published' or (ev.status = 'in_progress' and ev.registration_closes_at is not null and ev.registration_closes_at > now()))
     or (ev.registration_opens_at is not null and ev.registration_opens_at > now())
     or (ev.registration_closes_at is not null and ev.registration_closes_at <= now()) then
    raise exception 'Registration is not open for this event' using errcode = '22023';
  end if;
  return ev;
end $$;
