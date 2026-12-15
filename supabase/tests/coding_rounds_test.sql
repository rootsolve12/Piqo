-- Coding rounds: hidden tests stay hidden, attempts are timed and locked, grading is recorded by staff only.
\set ON_ERROR_STOP 1
reset role;
insert into public.colleges (id, name, slug) values ('96000000-0000-0000-0000-000000000001', 'Code College', 'code-college');
insert into auth.users (id, email) values
  ('96000000-0000-0000-0000-0000000000a1', 'org@code.test'),
  ('96000000-0000-0000-0000-0000000000b1', 's1@code.test'),
  ('96000000-0000-0000-0000-0000000000c1', 'out@code.test');
insert into public.events (id, college_id, created_by, title, status) values
  ('96000000-0000-0000-0000-0000000000e1', '96000000-0000-0000-0000-000000000001', '96000000-0000-0000-0000-0000000000a1', 'Code Night', 'in_progress');
insert into public.rounds (id, event_id, name, type, position, quiz_minutes, quiz_max_exits) values
  ('96000000-0000-0000-0000-0000000000f1', '96000000-0000-0000-0000-0000000000e1', 'Coding', 'coding', 1, 60, 0);
insert into public.coding_problems (id, round_id, position, title, statement, marks) values
  ('96000000-0000-0000-0000-000000000a01', '96000000-0000-0000-0000-0000000000f1', 1, 'Add', 'Add two numbers', 10);
insert into public.coding_tests (id, problem_id, position, input, expected, is_sample, weight) values
  ('96000000-0000-0000-0000-000000000b01', '96000000-0000-0000-0000-000000000a01', 1, '1 2', '3', true, 1),
  ('96000000-0000-0000-0000-000000000b02', '96000000-0000-0000-0000-000000000a01', 2, '5 7', '12', false, 1),
  ('96000000-0000-0000-0000-000000000b03', '96000000-0000-0000-0000-000000000a01', 3, '0 0', '0', false, 2);
insert into public.registrations (id, event_id, user_id, status) values
  ('96000000-0000-0000-0000-000000000501', '96000000-0000-0000-0000-0000000000e1', '96000000-0000-0000-0000-0000000000b1', 'approved');

do $$
declare p jsonb; a uuid; sid uuid; s numeric;
begin
  perform set_config('request.jwt.claim.sub', '96000000-0000-0000-0000-0000000000c1', false);
  set local role authenticated;
  begin
    perform public.coding_start('96000000-0000-0000-0000-0000000000f1');
    raise exception 'FAIL: unregistered user started';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  reset role;

  perform set_config('request.jwt.claim.sub', '96000000-0000-0000-0000-0000000000b1', false);
  set local role authenticated;
  assert (select count(*) from public.coding_tests) = 0 and (select count(*) from public.coding_problems) = 0, 'students cannot read tests or problems directly';
  p := public.coding_start('96000000-0000-0000-0000-0000000000f1');
  a := (p -> 'attempt' ->> 'id')::uuid;
  assert jsonb_array_length(p -> 'problems') = 1 and jsonb_array_length(p -> 'problems' -> 0 -> 'samples') = 1, 'one problem with only the sample test';
  assert not (p::text like '%"12"%'), 'hidden expected output not leaked';
  perform public.coding_save(a, '96000000-0000-0000-0000-000000000a01', 'python', 'print(1)');
  perform public.coding_save(a, '96000000-0000-0000-0000-000000000a01', 'python', 'print(3)');
  begin
    perform public.coding_save(a, '96000000-0000-0000-0000-000000000a01', 'cobol', 'x');
    raise exception 'FAIL: disallowed language saved';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  p := public.coding_start('96000000-0000-0000-0000-0000000000f1');
  assert p -> 'submissions' -> 0 ->> 'code' = 'print(3)', 'code persisted';
  perform public.coding_enter(a);
  p := public.coding_violation(a);
  assert p -> 'attempt' ->> 'submitted_at' is not null and p -> 'attempt' ->> 'ended_reason' = 'left_fullscreen', 'leaving ends the attempt';
  begin
    perform public.coding_save(a, '96000000-0000-0000-0000-000000000a01', 'python', 'x');
    raise exception 'FAIL: saved after the attempt ended';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  select id into sid from public.coding_submissions limit 1;
  begin
    perform public.coding_record_result(sid, '[]');
    raise exception 'FAIL: student recorded a result';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  reset role;

  perform set_config('request.jwt.claim.sub', '96000000-0000-0000-0000-0000000000a1', false);
  set local role authenticated;
  assert jsonb_array_length(public.coding_grading_input(sid) -> 'tests') = 3, 'organizer sees every test';
  s := public.coding_record_result(sid, '[{"test_id":"96000000-0000-0000-0000-000000000b01","passed":true},{"test_id":"96000000-0000-0000-0000-000000000b02","passed":true},{"test_id":"96000000-0000-0000-0000-000000000b03","passed":false}]');
  assert s = 5, 'weights 1+1 of 4 passed gives 5 of 10';
  assert (select score from public.coding_attempts) = 5, 'attempt total updated';
  reset role;
end $$;
