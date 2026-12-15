-- AI grading: the organizer's setting gates it, input is blind, 'auto' labels the score, a human edit clears the label.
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
insert into public.colleges (id, name, slug) values ('94000000-0000-0000-0000-000000000001', 'AI College', 'ai-college');
insert into auth.users (id, email) values
  ('94000000-0000-0000-0000-0000000000a1', 'org@ai.test'),
  ('94000000-0000-0000-0000-0000000000b1', 'st@ai.test'),
  ('94000000-0000-0000-0000-0000000000c1', 'judge@ai.test'),
  ('94000000-0000-0000-0000-0000000000d1', 'rando@ai.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('94000000-0000-0000-0000-0000000000e1', '94000000-0000-0000-0000-000000000001', '94000000-0000-0000-0000-0000000000a1', 'AI Night', 'in_progress');
insert into public.rounds (id, event_id, name, type, position, rubric, ai_guidance) values
  ('94000000-0000-0000-0000-0000000000f1', '94000000-0000-0000-0000-0000000000e1', 'Demo', 'presentation', 1, '[{"name":"Clarity","max":5},{"name":"Depth","max":5}]', 'Reward working demos');
insert into public.registrations (id, event_id, user_id, status) values
  ('94000000-0000-0000-0000-000000000501', '94000000-0000-0000-0000-0000000000e1', '94000000-0000-0000-0000-0000000000b1', 'approved');
insert into public.submissions (id, round_id, registration_id, content, links) values
  ('94000000-0000-0000-0000-000000000601', '94000000-0000-0000-0000-0000000000f1', '94000000-0000-0000-0000-000000000501', 'We built a thing', '[{"url":"https://x.test/d","label":"Demo"}]');
insert into public.event_judges (event_id, user_id, status) values ('94000000-0000-0000-0000-0000000000e1', '94000000-0000-0000-0000-0000000000c1', 'accepted');

select pg_temp.act_as('94000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_error($$select public.ai_grading_input('94000000-0000-0000-0000-000000000601')$$, 'AI off by default');
select pg_temp.expect_error($$select public.save_ai_evaluation('94000000-0000-0000-0000-000000000601', '{"Clarity":3,"Depth":3}', 'x')$$, 'save while off');

reset role;
update public.events set ai_grading = 'suggest' where id = '94000000-0000-0000-0000-0000000000e1';
select pg_temp.act_as('94000000-0000-0000-0000-0000000000d1');
select pg_temp.expect_error($$select public.ai_grading_input('94000000-0000-0000-0000-000000000601')$$, 'stranger reads input');
select pg_temp.act_as('94000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_error($$select public.ai_grading_input('94000000-0000-0000-0000-000000000601')$$, 'student reads input');

select pg_temp.act_as('94000000-0000-0000-0000-0000000000c1');
do $$
declare i jsonb;
begin
  i := public.ai_grading_input('94000000-0000-0000-0000-000000000601');
  assert i ->> 'mode' = 'suggest' and i -> 'round' ->> 'guidance' = 'Reward working demos', 'mode and guidance';
  assert jsonb_array_length(i -> 'rubric') = 2, 'rubric returned';
  assert not (i::text like '%ai.test%' or i::text like '%b1%'), 'no identity in input';
  assert public.save_ai_evaluation('94000000-0000-0000-0000-000000000601', '{"Clarity":4,"Depth":3}', 'ok') = 'draft', 'suggest saves a draft';
  assert (select ai_assisted from public.score_drafts where submission_id = '94000000-0000-0000-0000-000000000601'), 'draft labelled';
  assert (select count(*) from public.scores) = 0, 'no final score in suggest mode';
end $$;

reset role;
update public.events set ai_grading = 'auto' where id = '94000000-0000-0000-0000-0000000000e1';
select pg_temp.act_as('94000000-0000-0000-0000-0000000000c1');
do $$
begin
  assert public.save_ai_evaluation('94000000-0000-0000-0000-000000000601', '{"Clarity":4,"Depth":3}', 'good') = 'submitted', 'auto submits';
  assert (select ai_assisted and total = 7 from public.scores), 'score labelled AI-assisted with the right total';
  perform public.submit_evaluation('94000000-0000-0000-0000-000000000601', '{"Clarity":5,"Depth":3}', 'human edit');
  assert (select not ai_assisted and total = 8 from public.scores), 'human edit clears the label';
end $$;
reset role;
