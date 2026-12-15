-- Consequences for leaving a locked-down quiz. The browser reports each exit from full screen, and each
-- time a student re-opens an attempt they already started. Once the allowed number is passed the attempt is
-- submitted as it stands and cannot be opened again. The organizer sets the allowance per round (0 = none).

alter table public.rounds add column quiz_max_exits int not null default 0 check (quiz_max_exits between 0 and 10);
alter table public.quiz_attempts add column entered_at timestamptz, add column exits int not null default 0, add column ended_reason text;

create or replace function public.quiz_payload(p_attempt public.quiz_attempts)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', p_attempt.id, 'round_id', p_attempt.round_id, 'started_at', p_attempt.started_at,
      'deadline', p_attempt.deadline, 'answers', p_attempt.answers, 'flagged', p_attempt.flagged,
      'submitted_at', p_attempt.submitted_at, 'score', p_attempt.score, 'max_score', p_attempt.max_score,
      'exits', p_attempt.exits, 'ended_reason', p_attempt.ended_reason,
      'max_exits', (select r.quiz_max_exits from public.rounds r where r.id = p_attempt.round_id)),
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

-- Count one exit; past the allowance, submit the attempt and close it for good.
create or replace function public.quiz_count_exit(p_attempt uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.quiz_attempts;
  v_allowed int;
begin
  select a.* into v_attempt from public.quiz_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then return public.quiz_payload(v_attempt); end if;
  select quiz_max_exits into v_allowed from public.rounds where id = v_attempt.round_id;
  update public.quiz_attempts set exits = exits + 1 where id = p_attempt returning * into v_attempt;
  if v_attempt.exits > v_allowed then
    perform public.quiz_submit(p_attempt);
    update public.quiz_attempts set ended_reason = p_reason where id = p_attempt returning * into v_attempt;
  end if;
  return public.quiz_payload(v_attempt);
end $$;

-- The student pressed Start. The first press is free; opening an attempt again after that counts as an exit.
create or replace function public.quiz_enter(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_attempt public.quiz_attempts;
begin
  select a.* into v_attempt from public.quiz_attempts a
    join public.registrations r on r.id = a.registration_id
   where a.id = p_attempt and r.user_id = auth.uid() for update of a;
  if not found then raise exception 'Attempt not found' using errcode = '42501'; end if;
  if v_attempt.submitted_at is not null then return public.quiz_payload(v_attempt); end if;
  if v_attempt.entered_at is null then
    update public.quiz_attempts set entered_at = now() where id = p_attempt returning * into v_attempt;
    return public.quiz_payload(v_attempt);
  end if;
  return public.quiz_count_exit(p_attempt, 'reopened');
end $$;

create or replace function public.quiz_violation(p_attempt uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select public.quiz_count_exit(p_attempt, 'left_fullscreen');
$$;

revoke execute on function public.quiz_count_exit(uuid, text) from public, anon, authenticated;
grant execute on function public.quiz_enter(uuid), public.quiz_violation(uuid) to authenticated;
revoke execute on function public.quiz_enter(uuid), public.quiz_violation(uuid) from anon, public;
