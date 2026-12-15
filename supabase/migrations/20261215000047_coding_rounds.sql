-- Coding assessments. Organizers write problems with hidden test cases; students write and save code in a timed,
-- locked attempt. Running the code needs a code runner that an organizer or evaluator triggers (the website's
-- /api/run-code), which records pass or fail per test here. Hidden tests and expected output never reach students.

alter type public.round_type add value if not exists 'coding';

create table public.coding_problems (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  position int not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  statement text not null check (char_length(btrim(statement)) between 1 and 8000),
  marks int not null default 10 check (marks between 1 and 1000),
  time_limit_ms int not null default 2000 check (time_limit_ms between 100 and 10000),
  starter_code jsonb not null default '{}'::jsonb,
  unique (round_id, position)
);

create table public.coding_tests (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.coding_problems (id) on delete cascade,
  position int not null,
  input text not null default '' check (char_length(input) <= 20000),
  expected text not null check (char_length(expected) <= 20000),
  is_sample boolean not null default false,
  weight int not null default 1 check (weight between 1 and 100),
  unique (problem_id, position)
);

create table public.coding_attempts (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  started_at timestamptz not null default now(),
  deadline timestamptz,
  entered_at timestamptz,
  exits int not null default 0,
  ended_reason text,
  submitted_at timestamptz,
  score numeric,
  max_score int,
  unique (round_id, registration_id)
);

create table public.coding_submissions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.coding_attempts (id) on delete cascade,
  problem_id uuid not null references public.coding_problems (id) on delete cascade,
  language text not null check (language in ('python', 'javascript', 'java', 'cpp', 'c')),
  code text not null default '' check (char_length(code) <= 100000),
  updated_at timestamptz not null default now(),
  results jsonb,
  score numeric,
  graded_at timestamptz,
  unique (attempt_id, problem_id)
);

alter table public.coding_problems enable row level security;
alter table public.coding_tests enable row level security;
alter table public.coding_attempts enable row level security;
alter table public.coding_submissions enable row level security;

create policy coding_problems_organizer on public.coding_problems for all to authenticated
  using (public.is_event_organizer(public.round_event_id(round_id)))
  with check (public.is_event_organizer(public.round_event_id(round_id)));
create policy coding_problems_judge_read on public.coding_problems for select to authenticated
  using (public.is_event_judge(public.round_event_id(round_id)));
create policy coding_tests_organizer on public.coding_tests for all to authenticated
  using (public.is_event_organizer(public.round_event_id((select p.round_id from public.coding_problems p where p.id = problem_id))))
  with check (public.is_event_organizer(public.round_event_id((select p.round_id from public.coding_problems p where p.id = problem_id))));

create policy coding_attempts_read on public.coding_attempts for select to authenticated
  using (
    exists (select 1 from public.registrations r where r.id = registration_id and r.user_id = auth.uid())
    or public.is_event_organizer(public.round_event_id(round_id))
    or public.is_event_judge(public.round_event_id(round_id)));
create policy coding_submissions_read on public.coding_submissions for select to authenticated
  using (exists (select 1 from public.coding_attempts a
                  where a.id = attempt_id
                    and (exists (select 1 from public.registrations r where r.id = a.registration_id and r.user_id = auth.uid())
                         or public.is_event_organizer(public.round_event_id(a.round_id))
                         or public.is_event_judge(public.round_event_id(a.round_id)))));

alter table public.rounds add column coding_languages text[] not null default '{python,javascript,java,cpp}';

create or replace function public.coding_payload(p_attempt public.coding_attempts)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', p_attempt.id, 'round_id', p_attempt.round_id, 'deadline', p_attempt.deadline,
      'submitted_at', p_attempt.submitted_at, 'score', p_attempt.score, 'max_score', p_attempt.max_score,
      'exits', p_attempt.exits, 'ended_reason', p_attempt.ended_reason,
      'max_exits', (select r.quiz_max_exits from public.rounds r where r.id = p_attempt.round_id),
      'languages', (select r.coding_languages from public.rounds r where r.id = p_attempt.round_id)),
    'problems', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'position', p.position, 'title', p.title, 'statement', p.statement, 'marks', p.marks,
        'time_limit_ms', p.time_limit_ms, 'starter_code', p.starter_code,
        'samples', coalesce((select jsonb_agg(jsonb_build_object('input', t.input, 'expected', t.expected) order by t.position)
                               from public.coding_tests t where t.problem_id = p.id and t.is_sample), '[]'::jsonb)) order by p.position)
        from public.coding_problems p where p.round_id = p_attempt.round_id), '[]'::jsonb),
    'submissions', coalesce((
      select jsonb_agg(jsonb_build_object('problem_id', s.problem_id, 'language', s.language, 'code', s.code))
        from public.coding_submissions s where s.attempt_id = p_attempt.id), '[]'::jsonb));
$$;

create or replace function public.coding_start(p_round uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_round public.rounds;
  v_reg public.registrations;
  v_attempt public.coding_attempts;
begin
  select * into v_round from public.rounds where id = p_round and type = 'coding';
  if not found then raise exception 'Not a coding round' using errcode = 'P0002'; end if;
  select * into v_reg from public.registrations where event_id = v_round.event_id and user_id = auth.uid() and status = 'approved';
  if not found then raise exception 'You are not approved for this event' using errcode = '42501'; end if;
  select * into v_attempt from public.coding_attempts where round_id = p_round and registration_id = v_reg.id;
  if not found then
    if v_round.starts_at is not null and v_round.starts_at > now() then raise exception 'This round has not opened yet'; end if;
    if v_round.ends_at is not null and v_round.ends_at < now() then raise exception 'This round has closed'; end if;
    if not exists (select 1 from public.coding_problems where round_id = p_round) then raise exception 'This round has no problems yet'; end if;
    insert into public.coding_attempts (round_id, registration_id, deadline)
    values (p_round, v_reg.id, least(
      case when v_round.quiz_minutes is null then null else now() + make_interval(mins => v_round.quiz_minutes) end, v_round.ends_at))
    returning * into v_attempt;
  end if;
  return public.coding_payload(v_attempt);
end $$;

create or replace function public.coding_save(p_attempt uuid, p_problem uuid, p_language text, p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.coding_attempts;
begin
  select a.* into v_attempt from public.coding_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid();
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then raise exception 'Already submitted'; end if;
  if v_attempt.deadline is not null and v_attempt.deadline < now() then raise exception 'Time is up'; end if;
  if not exists (select 1 from public.coding_problems where id = p_problem and round_id = v_attempt.round_id) then raise exception 'Unknown problem'; end if;
  if not exists (select 1 from public.rounds r where r.id = v_attempt.round_id and p_language = any (r.coding_languages)) then raise exception 'That language is not allowed in this round'; end if;
  insert into public.coding_submissions (attempt_id, problem_id, language, code)
  values (p_attempt, p_problem, p_language, left(p_code, 100000))
  on conflict (attempt_id, problem_id) do update set language = excluded.language, code = excluded.code, updated_at = now(),
    results = null, score = null, graded_at = null;
end $$;

create or replace function public.coding_submit(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.coding_attempts;
begin
  select a.* into v_attempt from public.coding_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is null then
    update public.coding_attempts a set submitted_at = now(),
      max_score = (select coalesce(sum(p.marks), 0) from public.coding_problems p where p.round_id = a.round_id)
     where a.id = p_attempt returning * into v_attempt;
  end if;
  return public.coding_payload(v_attempt);
end $$;

create or replace function public.coding_count_exit(p_attempt uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.coding_attempts;
  v_allowed int;
begin
  select a.* into v_attempt from public.coding_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then return public.coding_payload(v_attempt); end if;
  select quiz_max_exits into v_allowed from public.rounds where id = v_attempt.round_id;
  update public.coding_attempts set exits = exits + 1 where id = p_attempt returning * into v_attempt;
  if v_attempt.exits > v_allowed then
    perform public.coding_submit(p_attempt);
    update public.coding_attempts set ended_reason = p_reason where id = p_attempt returning * into v_attempt;
  end if;
  return public.coding_payload(v_attempt);
end $$;

create or replace function public.coding_enter(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.coding_attempts;
begin
  select a.* into v_attempt from public.coding_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then return public.coding_payload(v_attempt); end if;
  if v_attempt.entered_at is null then
    update public.coding_attempts set entered_at = now() where id = p_attempt returning * into v_attempt;
    return public.coding_payload(v_attempt);
  end if;
  return public.coding_count_exit(p_attempt, 'reopened');
end $$;

create or replace function public.coding_violation(p_attempt uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select public.coding_count_exit(p_attempt, 'left_fullscreen');
$$;

-- For the runner: one submission with every test, hidden ones included. Organizers and evaluators only.
create or replace function public.coding_grading_input(p_submission uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_sub public.coding_submissions;
  v_problem public.coding_problems;
  v_event uuid;
begin
  select * into v_sub from public.coding_submissions where id = p_submission;
  if not found then raise exception 'Submission not found' using errcode = 'P0002'; end if;
  select * into v_problem from public.coding_problems where id = v_sub.problem_id;
  v_event := public.round_event_id(v_problem.round_id);
  if not (public.is_event_organizer(v_event) or public.is_event_judge(v_event)) then raise exception 'Not allowed' using errcode = '42501'; end if;
  return jsonb_build_object('language', v_sub.language, 'code', v_sub.code, 'time_limit_ms', v_problem.time_limit_ms,
    'tests', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'input', t.input, 'expected', t.expected, 'weight', t.weight) order by t.position), '[]'::jsonb)
                from public.coding_tests t where t.problem_id = v_problem.id));
end $$;

-- Results from the runner: [{test_id, passed, status}]. The score is marks times the weight of passed tests.
create or replace function public.coding_record_result(p_submission uuid, p_results jsonb)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_sub public.coding_submissions;
  v_problem public.coding_problems;
  v_event uuid;
  v_total numeric;
  v_passed numeric;
  v_score numeric;
begin
  select * into v_sub from public.coding_submissions where id = p_submission;
  if not found then raise exception 'Submission not found' using errcode = 'P0002'; end if;
  select * into v_problem from public.coding_problems where id = v_sub.problem_id;
  v_event := public.round_event_id(v_problem.round_id);
  if not (public.is_event_organizer(v_event) or public.is_event_judge(v_event)) then raise exception 'Not allowed' using errcode = '42501'; end if;
  select coalesce(sum(weight), 0) into v_total from public.coding_tests where problem_id = v_problem.id;
  select coalesce(sum(t.weight), 0) into v_passed from public.coding_tests t
    where t.problem_id = v_problem.id
      and exists (select 1 from jsonb_array_elements(p_results) r where (r ->> 'test_id')::uuid = t.id and (r ->> 'passed')::boolean);
  v_score := case when v_total = 0 then 0 else round(v_problem.marks * v_passed / v_total, 2) end;
  update public.coding_submissions set results = p_results, score = v_score, graded_at = now() where id = p_submission;
  update public.coding_attempts a set score = (select coalesce(sum(s.score), 0) from public.coding_submissions s where s.attempt_id = a.id and s.score is not null)
   where a.id = v_sub.attempt_id;
  return v_score;
end $$;

revoke execute on function public.coding_payload(public.coding_attempts), public.coding_count_exit(uuid, text) from public, anon, authenticated;
grant execute on function public.coding_start(uuid), public.coding_save(uuid, uuid, text, text), public.coding_submit(uuid),
  public.coding_enter(uuid), public.coding_violation(uuid), public.coding_grading_input(uuid), public.coding_record_result(uuid, jsonb) to authenticated;
revoke execute on function public.coding_start(uuid), public.coding_save(uuid, uuid, text, text), public.coding_submit(uuid),
  public.coding_enter(uuid), public.coding_violation(uuid), public.coding_grading_input(uuid), public.coding_record_result(uuid, jsonb) from anon, public;
