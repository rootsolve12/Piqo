-- An organizer can create a draft event and get it back in one statement; strangers cannot see the draft;
-- a person with no college still cannot create events.
\set ON_ERROR_STOP 1

create or replace function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  if p_user is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;

reset role;
insert into public.colleges (id, name, slug) values ('60000000-0000-0000-0000-000000000001', 'Create College', 'create-college');
insert into auth.users (id, email) values
  ('60000000-0000-0000-0000-0000000000a1', 'org@create.test'),
  ('60000000-0000-0000-0000-0000000000a2', 'nocollege@create.test'),
  ('60000000-0000-0000-0000-0000000000a3', 'stranger@create.test');
update public.profiles set role = 'organizer', college_id = '60000000-0000-0000-0000-000000000001'
 where id = '60000000-0000-0000-0000-0000000000a1';
update public.profiles set role = 'organizer' where id = '60000000-0000-0000-0000-0000000000a2';

select pg_temp.act_as('60000000-0000-0000-0000-0000000000a1');
do $$
declare r record;
begin
  insert into public.events (college_id, title, team_min, team_max)
  values ('60000000-0000-0000-0000-000000000001', 'Created event', 20, 50)
  returning id, status, created_by into r;
  if r.status <> 'draft' then raise exception 'FAIL: new events start as drafts'; end if;
  if r.created_by <> '60000000-0000-0000-0000-0000000000a1' then raise exception 'FAIL: creator is the signed-in user'; end if;
  if not exists (select 1 from public.events where id = r.id) then raise exception 'FAIL: creator cannot read their own draft'; end if;
end $$;

select pg_temp.act_as('60000000-0000-0000-0000-0000000000a3');
do $$
begin
  if exists (select 1 from public.events where title = 'Created event') then raise exception 'FAIL: a stranger can read someone else''s draft'; end if;
end $$;

select pg_temp.act_as(null);
do $$
begin
  if exists (select 1 from public.events where title = 'Created event') then raise exception 'FAIL: signed-out visitor can read a draft'; end if;
end $$;

select pg_temp.act_as('60000000-0000-0000-0000-0000000000a2');
do $$
begin
  begin
    insert into public.events (college_id, title) values (null, 'No college event');
    raise exception 'FAIL: an account with no college should not create events';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;
reset role;
