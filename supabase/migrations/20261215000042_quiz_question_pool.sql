-- Question pools: an organizer can load more questions than a student sees. Each attempt draws its own
-- random set, in its own order, with the answer choices shuffled too, so two accounts never share a paper.
-- Grading maps the shuffled choice back to the stored correct answer inside the database.

alter table public.rounds add column quiz_pick int check (quiz_pick is null or quiz_pick between 1 and 200);
alter table public.quiz_attempts add column question_ids jsonb, add column option_order jsonb;

create or replace function public.quiz_payload(p_attempt public.quiz_attempts)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', p_attempt.id, 'round_id', p_attempt.round_id, 'started_at', p_attempt.started_at,
      'deadline', p_attempt.deadline, 'answers', p_attempt.answers, 'flagged', p_attempt.flagged,
      'submitted_at', p_attempt.submitted_at, 'score', p_attempt.score, 'max_score', p_attempt.max_score),
    'questions', coalesce(case
      when p_attempt.question_ids is null then (
        select jsonb_agg(jsonb_build_object('id', q.id, 'position', q.position, 'prompt', q.prompt, 'options', q.options, 'marks', q.marks) order by q.position)
          from public.quiz_questions q where q.round_id = p_attempt.round_id)
      else (
        select jsonb_agg(jsonb_build_object('id', q.id, 'position', t.n, 'prompt', q.prompt, 'marks', q.marks,
          'options', (select jsonb_agg(q.options -> (p.v)::int order by p.o)
                        from jsonb_array_elements_text(p_attempt.option_order -> q.id::text) with ordinality as p(v, o))) order by t.n)
          from jsonb_array_elements_text(p_attempt.question_ids) with ordinality as t(id, n)
          join public.quiz_questions q on q.id = t.id::uuid)
    end, '[]'::jsonb));
$$;

create or replace function public.quiz_start(p_round uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_round public.rounds;
  v_reg public.registrations;
  v_attempt public.quiz_attempts;
  v_ids jsonb;
  v_order jsonb;
begin
  select * into v_round from public.rounds where id = p_round and type = 'quiz';
  if not found then raise exception 'Not a quiz round' using errcode = 'P0002'; end if;
  select * into v_reg from public.registrations where event_id = v_round.event_id and user_id = auth.uid() and status = 'approved';
  if not found then raise exception 'You are not approved for this event' using errcode = '42501'; end if;
  select * into v_attempt from public.quiz_attempts where round_id = p_round and registration_id = v_reg.id;
  if not found then
    if v_round.starts_at is not null and v_round.starts_at > now() then raise exception 'This quiz has not opened yet'; end if;
    if v_round.ends_at is not null and v_round.ends_at < now() then raise exception 'This quiz has closed'; end if;
    if not exists (select 1 from public.quiz_questions where round_id = p_round) then raise exception 'This quiz has no questions yet'; end if;
    select jsonb_agg(id order by r), jsonb_object_agg(id::text, perm)
      into v_ids, v_order
      from (
        select q.id, random() as r,
               (select jsonb_agg(i - 1 order by random()) from generate_series(1, jsonb_array_length(q.options)) i) as perm
          from public.quiz_questions q where q.round_id = p_round
      ) s;
    -- keep only the requested number, in the shuffled order
    select jsonb_agg(x.v order by x.n) into v_ids
      from jsonb_array_elements_text(v_ids) with ordinality as x(v, n)
     where v_round.quiz_pick is null or x.n <= v_round.quiz_pick;
    insert into public.quiz_attempts (round_id, registration_id, deadline, question_ids, option_order)
    values (p_round, v_reg.id,
      least(
        case when v_round.quiz_minutes is null then null else now() + make_interval(mins => v_round.quiz_minutes) end,
        v_round.ends_at),
      v_ids, v_order)
    returning * into v_attempt;
  end if;
  return public.quiz_payload(v_attempt);
end $$;

create or replace function public.quiz_save(p_attempt uuid, p_question uuid, p_choice int, p_flag boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.quiz_attempts;
  v_opts int;
begin
  select a.* into v_attempt from public.quiz_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid();
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then raise exception 'Already submitted'; end if;
  if v_attempt.deadline is not null and v_attempt.deadline < now() then raise exception 'Time is up'; end if;
  if v_attempt.question_ids is not null and not (v_attempt.question_ids ? p_question::text) then raise exception 'Unknown question'; end if;
  select jsonb_array_length(options) into v_opts from public.quiz_questions where id = p_question and round_id = v_attempt.round_id;
  if v_opts is null then raise exception 'Unknown question'; end if;
  if p_choice is not null and (p_choice < 0 or p_choice >= v_opts) then raise exception 'Invalid choice'; end if;
  update public.quiz_attempts set
    answers = case when p_choice is null then answers - p_question::text else answers || jsonb_build_object(p_question::text, p_choice) end,
    flagged = case when p_flag then (case when flagged ? p_question::text then flagged else flagged || to_jsonb(p_question::text) end)
                   else coalesce((select jsonb_agg(x) from jsonb_array_elements(flagged) x where x <> to_jsonb(p_question::text)), '[]'::jsonb) end
   where id = p_attempt;
end $$;

create or replace function public.quiz_submit(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.quiz_attempts;
begin
  select a.* into v_attempt from public.quiz_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is null then
    update public.quiz_attempts a set
      submitted_at = now(),
      max_score = (select coalesce(sum(q.marks), 0) from public.quiz_questions q
                    where q.round_id = a.round_id and (a.question_ids is null or a.question_ids ? q.id::text)),
      score = (select coalesce(sum(q.marks), 0) from public.quiz_questions q
                where q.round_id = a.round_id
                  and (a.question_ids is null or a.question_ids ? q.id::text)
                  and a.answers ? q.id::text
                  and case when a.option_order is null then (a.answers ->> q.id::text)::int
                           else (a.option_order -> q.id::text ->> (a.answers ->> q.id::text)::int)::int end = q.correct_index)
     where a.id = p_attempt returning * into v_attempt;
  end if;
  return public.quiz_payload(v_attempt);
end $$;
