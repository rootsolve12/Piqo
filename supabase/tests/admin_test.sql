-- Behaviour tests for super admin powers: college admin requests, suspending colleges, moderation, audit log.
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
insert into auth.users (id, email) values
  ('50000000-0000-0000-0000-0000000000a1', 'root@orin.test'),
  ('50000000-0000-0000-0000-0000000000b1', 'dean@new.test'),
  ('50000000-0000-0000-0000-0000000000c1', 'student@new.test');
update public.profiles set role = 'super_admin' where id = '50000000-0000-0000-0000-0000000000a1';

-- A dean asks to bring a new college onto Orin
select pg_temp.act_as('50000000-0000-0000-0000-0000000000b1');
insert into public.college_admin_requests (id, user_id, college_name, college_city, designation, proof_url)
values ('50000000-0000-0000-0000-0000000000f1', '50000000-0000-0000-0000-0000000000b1',
        'New Tech Institute', 'Pune', 'Dean of Students', 'https://example.test/id.pdf');

-- Nobody but a super admin can approve it
select pg_temp.expect_error(
  $$select public.review_college_admin_request('50000000-0000-0000-0000-0000000000f1', true)$$, 'self approval');

select pg_temp.act_as('50000000-0000-0000-0000-0000000000a1');
select public.review_college_admin_request('50000000-0000-0000-0000-0000000000f1', true, 'Welcome aboard');
reset role;
select set_config('test.college', (select college_id::text from public.college_admin_requests
                                    where id = '50000000-0000-0000-0000-0000000000f1'), false);
do $$ begin
  assert (select slug from public.colleges where id = current_setting('test.college')::uuid) = 'new-tech-institute';
  assert (select role from public.profiles where id = '50000000-0000-0000-0000-0000000000b1') = 'college_admin';
  assert (select college_id::text from public.profiles where id = '50000000-0000-0000-0000-0000000000b1')
         = current_setting('test.college');
end $$;
select pg_temp.act_as('50000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_error(
  $$select public.review_college_admin_request('50000000-0000-0000-0000-0000000000f1', false, 'x')$$, 'second review');

-- The new college admin publishes an event; a student reports it
select pg_temp.act_as('50000000-0000-0000-0000-0000000000b1');
select set_config('test.event', gen_random_uuid()::text, false);
insert into public.events (id, college_id, title, starts_at)
values (current_setting('test.event')::uuid, current_setting('test.college')::uuid, 'Hack Pune', now() + interval '5 days');
select public.transition_event_status(current_setting('test.event')::uuid, 'pending_approval');
select public.transition_event_status(current_setting('test.event')::uuid, 'published');

reset role;
update public.profiles set college_id = current_setting('test.college')::uuid where id = '50000000-0000-0000-0000-0000000000c1';
select pg_temp.act_as('50000000-0000-0000-0000-0000000000c1');
insert into public.event_flags (id, event_id, reporter_id, reason)
values ('50000000-0000-0000-0000-0000000000d1', current_setting('test.event')::uuid,
        '50000000-0000-0000-0000-0000000000c1', 'The prize looks fake');
select pg_temp.expect_error(
  $$insert into public.event_flags (event_id, reporter_id, reason, status)
    values (current_setting('test.event')::uuid, '50000000-0000-0000-0000-0000000000c1', 'pre-closed', 'dismissed')$$,
  'reporter cannot close their own report');
select pg_temp.expect_error(
  $$select public.review_event_flag('50000000-0000-0000-0000-0000000000d1', true)$$, 'student moderating');
do $$ begin
  assert (select count(*) from public.audit_log) = 0, 'students cannot read the audit log';
end $$;

-- Super admin unpublishes it
select pg_temp.act_as('50000000-0000-0000-0000-0000000000a1');
select public.review_event_flag('50000000-0000-0000-0000-0000000000d1', true, 'Prize not verified');
do $$ begin
  assert (select status from public.events where id = current_setting('test.event')::uuid) = 'draft';
  assert (select status from public.event_flags where id = '50000000-0000-0000-0000-0000000000d1') = 'actioned';
end $$;

-- Suspending a college needs a reason, hides its events and blocks publishing
select pg_temp.expect_error(
  $$select public.set_college_status(current_setting('test.college')::uuid, 'suspended', '')$$, 'suspend without reason');
reset role;
update public.events set status = 'published' where id = current_setting('test.event')::uuid;
select pg_temp.act_as('50000000-0000-0000-0000-0000000000a1');
select public.set_college_status(current_setting('test.college')::uuid, 'suspended', 'Fake events');
select pg_temp.act_as('50000000-0000-0000-0000-0000000000c1');
do $$ begin
  assert (select count(*) from public.events where id = current_setting('test.event')::uuid) = 0,
    'suspended college events are hidden from students';
end $$;
select pg_temp.act_as('50000000-0000-0000-0000-0000000000b1');
select public.transition_event_status(current_setting('test.event')::uuid, 'draft');
select pg_temp.expect_error(
  $$select public.transition_event_status(current_setting('test.event')::uuid, 'pending_approval')$$,
  'suspended college submitting');
select pg_temp.expect_error(
  $$select public.set_college_status(current_setting('test.college')::uuid, 'active', 'please')$$, 'college admin restoring');

-- Audit trail: super admin sees everything, the college admin sees their college's entries
select pg_temp.act_as('50000000-0000-0000-0000-0000000000a1');
do $$ begin
  assert (select count(*) from public.audit_log where action = 'college.suspended') = 1;
  assert (select count(*) from public.audit_log where action = 'event_flag.unpublish') = 1;
  assert (select count(*) from public.audit_log where action = 'college_admin_request.approve') = 1;
end $$;
select pg_temp.act_as('50000000-0000-0000-0000-0000000000b1');
do $$ begin
  assert (select count(*) from public.audit_log where action = 'college.suspended') = 1, 'college admin sees own college';
end $$;
