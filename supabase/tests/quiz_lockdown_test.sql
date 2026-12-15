-- Leaving a locked quiz has consequences, and the server enforces them.
\set ON_ERROR_STOP 1
reset role;
insert into public.colleges (id, name, slug) values ('95000000-0000-0000-0000-000000000001', 'Lock College', 'lock-college');
insert into auth.users (id, email) values
  ('95000000-0000-0000-0000-0000000000a1', 'org@lock.test'),
  ('95000000-0000-0000-0000-0000000000b1', 's1@lock.test'),
  ('95000000-0000-0000-0000-0000000000b2', 's2@lock.test'),
  ('95000000-0000-0000-0000-0000000000b3', 's3@lock.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('95000000-0000-0000-0000-0000000000e1', '95000000-0000-0000-0000-000000000001', '95000000-0000-0000-0000-0000000000a1', 'Lock Night', 'in_progress');
insert into public.rounds (id, event_id, name, type, position, quiz_minutes, quiz_max_exits) values
  ('95000000-0000-0000-0000-0000000000f1', '95000000-0000-0000-0000-0000000000e1', 'Strict', 'quiz', 1, 30, 0),
  ('95000000-0000-0000-0000-0000000000f2', '95000000-0000-0000-0000-0000000000e1', 'Lenient', 'quiz', 2, 30, 1);
insert into public.quiz_questions (round_id, position, prompt, options, correct_index)
  select r, 1, 'Q', '["a","b"]', 0 from unnest(array['95000000-0000-0000-0000-0000000000f1','95000000-0000-0000-0000-0000000000f2']::uuid[]) r;
insert into public.registrations (event_id, user_id, status)
  select '95000000-0000-0000-0000-0000000000e1', id, 'approved' from auth.users where email like 's%@lock.test';

do $$
declare p jsonb; a uuid;
begin
  -- strict round: one exit ends the attempt for good
  perform set_config('request.jwt.claim.sub', '95000000-0000-0000-0000-0000000000b1', false);
  set local role authenticated;
  p := public.quiz_start('95000000-0000-0000-0000-0000000000f1');
  a := (p -> 'attempt' ->> 'id')::uuid;
  p := public.quiz_enter(a);
  assert p -> 'attempt' ->> 'submitted_at' is null and (p -> 'attempt' ->> 'exits')::int = 0, 'first start is free';
  p := public.quiz_violation(a);
  assert p -> 'attempt' ->> 'submitted_at' is not null and p -> 'attempt' ->> 'ended_reason' = 'left_fullscreen', 'exit ends a strict quiz';
  assert public.quiz_start('95000000-0000-0000-0000-0000000000f1') -> 'attempt' ->> 'submitted_at' is not null, 'cannot reopen';
  begin
    perform public.quiz_save(a, (select id from public.quiz_questions limit 1), 0, false);
    raise exception 'FAIL: saved after the quiz was ended';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  reset role;

  -- lenient round: one warning, the second exit ends it
  perform set_config('request.jwt.claim.sub', '95000000-0000-0000-0000-0000000000b2', false);
  set local role authenticated;
  p := public.quiz_start('95000000-0000-0000-0000-0000000000f2');
  a := (p -> 'attempt' ->> 'id')::uuid;
  perform public.quiz_enter(a);
  p := public.quiz_violation(a);
  assert p -> 'attempt' ->> 'submitted_at' is null and (p -> 'attempt' ->> 'exits')::int = 1, 'one warning allowed';
  p := public.quiz_violation(a);
  assert p -> 'attempt' ->> 'submitted_at' is not null, 'second exit ends it';
  reset role;

  -- re-opening a started attempt counts as an exit
  perform set_config('request.jwt.claim.sub', '95000000-0000-0000-0000-0000000000b3', false);
  set local role authenticated;
  p := public.quiz_start('95000000-0000-0000-0000-0000000000f1');
  a := (p -> 'attempt' ->> 'id')::uuid;
  perform public.quiz_enter(a);
  p := public.quiz_enter(a);
  assert p -> 'attempt' ->> 'ended_reason' = 'reopened', 'reopening ends a strict quiz';
  reset role;
end $$;
