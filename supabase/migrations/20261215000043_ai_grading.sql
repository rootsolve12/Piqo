-- Optional AI-assisted checking. The organizer decides per event whether it is allowed:
--   off      no AI (default)
--   suggest  the model fills an evaluator's draft; the evaluator reviews and submits
--   auto     the model's scores are submitted as the evaluator's evaluation, labelled AI-assisted
-- Criteria come from the round rubric, plus free-text guidance the organizer writes per round.

alter table public.events add column ai_grading text not null default 'off' check (ai_grading in ('off', 'suggest', 'auto'));
alter table public.rounds add column ai_guidance text check (char_length(ai_guidance) <= 2000);
alter table public.scores add column ai_assisted boolean not null default false;
alter table public.score_drafts add column ai_assisted boolean not null default false;

-- The label follows the content: a human edit after an AI evaluation clears it.
create or replace function public.scores_ai_label() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.criteria is distinct from old.criteria or new.comment is distinct from old.comment then
    new.ai_assisted := coalesce(current_setting('orin.ai', true), '') = 'on';
  end if;
  return new;
end $$;
create trigger scores_ai_label before insert or update on public.scores for each row execute function public.scores_ai_label();

-- What the model may see: the written work and the rubric. Never a name, college or email.
create or replace function public.ai_grading_input(p_submission uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_event uuid := public.submission_event_id(p_submission);
  v_mode text;
  v_round public.rounds;
  v_sub public.submissions;
begin
  if not (public.is_event_judge(v_event) or public.is_event_organizer(v_event)) then
    raise exception 'You cannot evaluate this entry' using errcode = '42501';
  end if;
  select ai_grading into v_mode from public.events where id = v_event;
  if v_mode = 'off' then raise exception 'The organizer has not allowed AI checking for this event' using errcode = '22023'; end if;
  if exists (select 1 from public.judge_conflicts where submission_id = p_submission and judge_id = auth.uid()) then
    raise exception 'You declared a conflict of interest for this entry' using errcode = '22023';
  end if;
  select * into v_sub from public.submissions where id = p_submission;
  select * into v_round from public.rounds where id = v_sub.round_id;
  return jsonb_build_object(
    'mode', v_mode,
    'round', jsonb_build_object('name', v_round.name, 'type', v_round.type, 'instructions', v_round.instructions, 'guidance', v_round.ai_guidance),
    'rubric', case when jsonb_array_length(v_round.rubric) > 0 then v_round.rubric
      else '[{"name":"Innovation","max":10},{"name":"Technical depth","max":10},{"name":"Impact","max":10},{"name":"Design and usability","max":10},{"name":"Presentation","max":10},{"name":"Feasibility","max":10}]'::jsonb end,
    'content', coalesce(v_sub.content, ''),
    'links', (select coalesce(jsonb_agg(l ->> 'url'), '[]'::jsonb) from jsonb_array_elements(coalesce(v_sub.links, '[]'::jsonb)) l),
    'files', (select coalesce(jsonb_agg(f ->> 'name'), '[]'::jsonb) from jsonb_array_elements(coalesce(v_sub.files, '[]'::jsonb)) f));
end $$;

-- Store the model's result as the caller's draft, or as their final evaluation when the event allows 'auto'.
create or replace function public.save_ai_evaluation(p_submission uuid, p_criteria jsonb, p_comment text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid := public.submission_event_id(p_submission);
  v_mode text;
begin
  if not (public.is_event_judge(v_event) or public.is_event_organizer(v_event)) then
    raise exception 'You cannot evaluate this entry' using errcode = '42501';
  end if;
  select ai_grading into v_mode from public.events where id = v_event;
  if v_mode = 'off' then raise exception 'The organizer has not allowed AI checking for this event' using errcode = '22023'; end if;
  if v_mode = 'auto' then
    perform set_config('orin.ai', 'on', true);
    perform public.submit_evaluation(p_submission, p_criteria, p_comment);
    perform set_config('orin.ai', '', true);
    return 'submitted';
  end if;
  if exists (select 1 from public.judge_conflicts where submission_id = p_submission and judge_id = auth.uid()) then
    raise exception 'You declared a conflict of interest for this entry' using errcode = '22023';
  end if;
  insert into public.score_drafts (submission_id, judge_id, criteria, comment, ai_assisted)
  values (p_submission, auth.uid(), p_criteria, left(nullif(btrim(p_comment), ''), 2000), true)
  on conflict (submission_id, judge_id) do update
    set criteria = excluded.criteria, comment = excluded.comment, ai_assisted = true, updated_at = now();
  return 'draft';
end $$;

grant execute on function public.ai_grading_input(uuid), public.save_ai_evaluation(uuid, jsonb, text) to authenticated;
revoke execute on function public.ai_grading_input(uuid), public.save_ai_evaluation(uuid, jsonb, text) from anon, public;
