-- Removes everything student-demo-seed.sql created. Rows are found by their de000000- id prefix.
-- The profile headline, bio and skills the seed filled in are cleared only if they still hold the demo text.
do $remove$
begin
  delete from public.projects where id::text like 'de000000-%';
  delete from public.events where id::text like 'de000000-%';           -- rounds, registrations, teams, scores and more cascade
  delete from public.circles where id::text like 'de000000-%';
  delete from public.opportunities where id::text like 'de000000-%';
  delete from public.achievements where id::text like 'de000000-%';
  delete from public.mentor_requests where id::text like 'de000000-%';
  delete from public.support_tickets where id::text like 'de000000-%';
  delete from public.saved_lists where id::text like 'de000000-%';
  delete from public.notifications where id::text like 'de000000-%';
  delete from public.certificates where id::text like 'de000000-%';
  update public.profiles set headline = null where headline like 'Demo profile:%';
  update public.profiles set bio = null where bio like 'Demo bio.%';
  update public.profiles set skills = '{}' where skills = '{React,Python,UI design}';
  update public.portfolio_settings set featured = '{}' where featured::text like '%de000000-%';
  delete from public.notifications where title like '%[Demo]%' or body like '%[Demo]%';
end
$remove$;
