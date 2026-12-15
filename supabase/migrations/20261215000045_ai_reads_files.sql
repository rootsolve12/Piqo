-- The AI checker can read the files a team attached (slides, documents, text), and the organizer's marking
-- instructions can be longer. The paths go only to an evaluator or organizer of the event, who can already open them.

alter table public.rounds drop constraint rounds_ai_guidance_check;
alter table public.rounds add constraint rounds_ai_guidance_check check (char_length(ai_guidance) <= 6000);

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
    'files', (select coalesce(jsonb_agg(f ->> 'name'), '[]'::jsonb) from jsonb_array_elements(coalesce(v_sub.files, '[]'::jsonb)) f),
    'file_paths', (select coalesce(jsonb_agg(jsonb_build_object('name', f ->> 'name', 'path', f ->> 'path')), '[]'::jsonb) from jsonb_array_elements(coalesce(v_sub.files, '[]'::jsonb)) f));
end $$;
