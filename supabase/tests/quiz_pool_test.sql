-- Question pools: each attempt draws its own questions and choice order, and grading still maps back correctly.
\set ON_ERROR_STOP 1
create or replace function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  if p_user is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;

reset role;
insert into public.colleges (id, name, slug) values ('93000000-0000-0000-0000-000000000001', 'Pool College', 'pool-college');
insert into auth.users (id, email)
  select ('93000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid, 'p' || n || '@pool.test' from generate_series(1, 12) n;
insert into auth.users (id, email) values ('93000000-0000-0000-0000-0000000000a1', 'org@pool.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('93000000-0000-0000-0000-0000000000e1', '93000000-0000-0000-0000-000000000001', '93000000-0000-0000-0000-0000000000a1', 'Pool Night', 'in_progress');
insert into public.rounds (id, event_id, name, type, position, quiz_minutes, quiz_pick) values
  ('93000000-0000-0000-0000-0000000000f1', '93000000-0000-0000-0000-0000000000e1', 'Pool', 'quiz', 1, 30, 5);
-- 12 questions, 4 choices each; the right answer is always the text "right"
insert into public.quiz_questions (round_id, position, prompt, options, correct_index, marks)
  select '93000000-0000-0000-0000-0000000000f1', n, 'Q' || n, '["w1","w2","right","w3"]', 2, 2 from generate_series(1, 12) n;
insert into public.registrations (event_id, user_id, status)
  select '93000000-0000-0000-0000-0000000000e1', ('93000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid, 'approved' from generate_series(1, 12) n;

do $$
declare
  u uuid; p jsonb; first_ids text; sigs text[] := '{}'; sig text; right_idx int; q jsonb; score int;
begin
  for i in 1..12 loop
    u := ('93000000-0000-0000-0000-0000000001' || lpad(i::text, 2, '0'))::uuid;
    perform set_config('request.jwt.claim.sub', u::text, false);
    set local role authenticated;
    p := public.quiz_start('93000000-0000-0000-0000-0000000000f1');
    assert jsonb_array_length(p -> 'questions') = 5, 'pool of 12 serves exactly 5';
    assert (select count(distinct x ->> 'id') from jsonb_array_elements(p -> 'questions') x) = 5, 'no repeated question';
    assert not (p::text like '%correct_index%'), 'answers not leaked';
    sig := (select string_agg(x ->> 'id', ',') from jsonb_array_elements(p -> 'questions') x);
    sigs := sigs || sig;
    -- re-opening gives the same paper
    assert (public.quiz_start('93000000-0000-0000-0000-0000000000f1') -> 'questions') = (p -> 'questions'), 'same paper on return';
    -- answer the first 3 correctly (look up where "right" landed), the 4th wrongly, leave the 5th
    for k in 0..3 loop
      q := p -> 'questions' -> k;
      right_idx := (select o.i - 1 from jsonb_array_elements_text(q -> 'options') with ordinality o(v, i) where o.v = 'right');
      perform public.quiz_save((p -> 'attempt' ->> 'id')::uuid, (q ->> 'id')::uuid,
        case when k < 3 then right_idx else (right_idx + 1) % 4 end, false);
    end loop;
    p := public.quiz_submit((p -> 'attempt' ->> 'id')::uuid);
    assert (p -> 'attempt' ->> 'score')::int = 6 and (p -> 'attempt' ->> 'max_score')::int = 10, 'graded 6 of 10 on the drawn five';
    reset role;
  end loop;
  assert (select count(distinct s) from unnest(sigs) s) > 1, 'different students get different papers';
end $$;

-- A question outside the student's draw is refused
reset role;
do $$
declare p jsonb; outside uuid; u uuid := '93000000-0000-0000-0000-000000000101';
begin
  select id into outside from public.quiz_questions q
   where q.round_id = '93000000-0000-0000-0000-0000000000f1'
     and not exists (select 1 from public.quiz_attempts a join public.registrations r on r.id = a.registration_id
                      where r.user_id = u and a.question_ids ? q.id::text) limit 1;
  update public.quiz_attempts set submitted_at = null, deadline = now() + interval '5 minutes'
   where registration_id = (select id from public.registrations where user_id = u);
  perform set_config('request.jwt.claim.sub', u::text, false);
  set local role authenticated;
  begin
    perform public.quiz_save((select a.id from public.quiz_attempts a join public.registrations r on r.id = a.registration_id where r.user_id = u), outside, 0, false);
    raise exception 'FAIL: saved an answer for an undrawn question';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
  reset role;
end $$;
