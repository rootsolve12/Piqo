-- Creating an event from the web or the app failed with "new row violates row-level security policy
-- for table events", even for an organizer with a college. The client inserts and asks for the new
-- row back, and that read is checked against events_read. events_read looks the person up in
-- event_organizers (or their college), but a row inserted by the same statement cannot be seen by that
-- lookup yet, and the owner row is added by a trigger after the insert. So a draft was refused at the
-- moment it was created. The creator can always read their own event.
drop policy events_read on public.events;
create policy events_read on public.events for select to anon, authenticated
  using (public.can_view_event(id) or created_by = auth.uid());
