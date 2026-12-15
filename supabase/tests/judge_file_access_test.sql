-- Accepted judges can read files attached to entries in their event; other signed-in people cannot.
\set ON_ERROR_STOP 1
create or replace function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  if p_user is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;

reset role;
insert into public.colleges (id, name, slug) values ('96000000-0000-0000-0000-000000000001', 'File College', 'file-college');
insert into auth.users (id, email) values
  ('96000000-0000-0000-0000-0000000000a1', 'org@file.test'),
  ('96000000-0000-0000-0000-0000000000b1', 'st@file.test'),
  ('96000000-0000-0000-0000-0000000000c1', 'judge@file.test'),
  ('96000000-0000-0000-0000-0000000000d1', 'rando@file.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('96000000-0000-0000-0000-0000000000e1', '96000000-0000-0000-0000-000000000001', '96000000-0000-0000-0000-0000000000a1', 'File Night', 'in_progress');
insert into public.registrations (id, event_id, user_id, status) values
  ('96000000-0000-0000-0000-000000000501', '96000000-0000-0000-0000-0000000000e1', '96000000-0000-0000-0000-0000000000b1', 'approved');
insert into public.event_judges (event_id, user_id, status) values ('96000000-0000-0000-0000-0000000000e1', '96000000-0000-0000-0000-0000000000c1', 'accepted');
insert into storage.objects (bucket_id, name, owner) values
  ('submissions', '96000000-0000-0000-0000-000000000501/r1/deck.pptx', '96000000-0000-0000-0000-0000000000b1');

select pg_temp.act_as('96000000-0000-0000-0000-0000000000c1');
do $$ begin
  assert (select count(*) from storage.objects where bucket_id = 'submissions') = 1, 'judge sees the entry file';
end $$;
select pg_temp.act_as('96000000-0000-0000-0000-0000000000b1');
do $$ begin
  assert (select count(*) from storage.objects where bucket_id = 'submissions') = 1, 'owner sees the file';
end $$;
select pg_temp.act_as('96000000-0000-0000-0000-0000000000d1');
do $$ begin
  assert (select count(*) from storage.objects where bucket_id = 'submissions') = 0, 'a stranger sees nothing';
end $$;
reset role;
select 'judge_file_access_test ok';
