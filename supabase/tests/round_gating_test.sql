-- Round gating: published results decide who may enter the next round; non-attendees are marked out.
\set ON_ERROR_STOP 1
create or replace function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  if p_user is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.expect_error(p_sql text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL: expected an error: %', p_label;
exception
  when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  when others then null;
end $$;

reset role;
insert into public.colleges (id, name, slug) values ('95000000-0000-0000-0000-000000000001', 'Gate College', 'gate-college');
insert into auth.users (id, email) values
  ('95000000-0000-0000-0000-0000000000a1', 'org@gate.test'),
  ('95000000-0000-0000-0000-0000000000b1', 'pass@gate.test'),
  ('95000000-0000-0000-0000-0000000000b2', 'fail@gate.test'),
  ('95000000-0000-0000-0000-0000000000b3', 'absent@gate.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('95000000-0000-0000-0000-0000000000e1', '95000000-0000-0000-0000-000000000001', '95000000-0000-0000-0000-0000000000a1', 'Gate Night', 'in_progress');
insert into public.rounds (id, event_id, name, type, position) values
  ('95000000-0000-0000-0000-0000000000f1', '95000000-0000-0000-0000-0000000000e1', 'Pitch', 'submission', 1),
  ('95000000-0000-0000-0000-0000000000f2', '95000000-0000-0000-0000-0000000000e1', 'Prototype', 'submission', 2);
insert into public.registrations (id, event_id, user_id, status) values
  ('95000000-0000-0000-0000-000000000501', '95000000-0000-0000-0000-0000000000e1', '95000000-0000-0000-0000-0000000000b1', 'approved'),
  ('95000000-0000-0000-0000-000000000502', '95000000-0000-0000-0000-0000000000e1', '95000000-0000-0000-0000-0000000000b2', 'approved'),
  ('95000000-0000-0000-0000-000000000503', '95000000-0000-0000-0000-0000000000e1', '95000000-0000-0000-0000-0000000000b3', 'approved');

-- Before any results, nobody is held back.
do $$ begin
  assert public.can_enter_round('95000000-0000-0000-0000-000000000501', '95000000-0000-0000-0000-0000000000f2'), 'open before results';
  assert public.can_enter_round('95000000-0000-0000-0000-000000000503', '95000000-0000-0000-0000-0000000000f2'), 'open before results, absentee';
end $$;

-- A student who is not the organizer cannot publish.
select pg_temp.act_as('95000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_error($$select public.publish_round_results('95000000-0000-0000-0000-0000000000f1', array['95000000-0000-0000-0000-000000000501']::uuid[])$$, 'student publishes');

-- The organizer advances one person; the other two (one failed, one never came) are marked out.
select pg_temp.act_as('95000000-0000-0000-0000-0000000000a1');
do $$
declare r jsonb;
begin
  r := public.publish_round_results('95000000-0000-0000-0000-0000000000f1', array['95000000-0000-0000-0000-000000000501']::uuid[]);
  assert (r ->> 'advanced')::int = 1 and (r ->> 'eliminated')::int = 2, 'one advances, two out';
end $$;

reset role;
do $$ begin
  assert public.can_enter_round('95000000-0000-0000-0000-000000000501', '95000000-0000-0000-0000-0000000000f2'), 'advanced can enter';
  assert not public.can_enter_round('95000000-0000-0000-0000-000000000502', '95000000-0000-0000-0000-0000000000f2'), 'failed cannot enter';
  assert not public.can_enter_round('95000000-0000-0000-0000-000000000503', '95000000-0000-0000-0000-0000000000f2'), 'absentee cannot enter';
  assert public.can_enter_round('95000000-0000-0000-0000-000000000503', '95000000-0000-0000-0000-0000000000f1'), 'results of a round do not lock that round itself';
end $$;

-- Submissions: the eliminated student is refused in round 2, the advanced student is not.
select pg_temp.act_as('95000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_error($$insert into public.submissions (round_id, registration_id, content) values ('95000000-0000-0000-0000-0000000000f2', '95000000-0000-0000-0000-000000000502', 'let me in')$$, 'eliminated submits');
select pg_temp.act_as('95000000-0000-0000-0000-0000000000b1');
insert into public.submissions (round_id, registration_id, content) values ('95000000-0000-0000-0000-0000000000f2', '95000000-0000-0000-0000-000000000501', 'my prototype');

-- Attempts are refused by the trigger.
reset role;
select pg_temp.expect_error($$insert into public.quiz_attempts (round_id, registration_id) values ('95000000-0000-0000-0000-0000000000f2', '95000000-0000-0000-0000-000000000502')$$, 'eliminated quiz attempt');

-- Publishing again after a change updates only what changed.
select pg_temp.act_as('95000000-0000-0000-0000-0000000000a1');
do $$
declare r jsonb;
begin
  r := public.publish_round_results('95000000-0000-0000-0000-0000000000f1', array['95000000-0000-0000-0000-000000000501','95000000-0000-0000-0000-000000000502']::uuid[]);
  assert (r ->> 'advanced')::int = 1, 'only the changed row is written';
end $$;
reset role;
do $$ begin
  assert public.can_enter_round('95000000-0000-0000-0000-000000000502', '95000000-0000-0000-0000-0000000000f2'), 'second chance lets them in';
end $$;
select 'round_gating_test ok';
