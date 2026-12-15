-- Round by round: only people who advanced from the earlier rounds can enter the next one.
-- Once an organizer publishes the results of a round, everyone approved who was not on the advance list
-- (including people who never took part) is marked out, and the server refuses their entry to later rounds.

alter table public.rounds add column if not exists pass_score numeric check (pass_score is null or pass_score >= 0);

-- Can this registration enter this round? Approved, and for every earlier round whose results have been
-- published, it must have advanced. Rounds with no published results do not hold anyone back.
create or replace function public.can_enter_round(p_registration uuid, p_round uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
      select 1 from public.registrations reg
       where reg.id = p_registration and reg.status = 'approved'
    )
    and not exists (
      select 1
        from public.rounds cur
        join public.rounds prev on prev.event_id = cur.event_id and prev.position < cur.position
       where cur.id = p_round
         and exists (select 1 from public.round_outcomes o where o.round_id = prev.id and o.outcome <> 'pending')
         and not exists (
           select 1 from public.round_outcomes o2
            where o2.round_id = prev.id and o2.registration_id = p_registration and o2.outcome = 'advanced'
         )
    )
$$;
revoke execute on function public.can_enter_round(uuid, uuid) from public, anon;
grant execute on function public.can_enter_round(uuid, uuid) to authenticated;

-- Quiz and coding attempts are only created inside their start functions, so a trigger covers both.
create or replace function public.gate_round_entry()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_enter_round(new.registration_id, new.round_id) then
    raise exception 'You did not advance from an earlier round, so this round is closed to you.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.gate_round_entry() from public, anon, authenticated;

create trigger quiz_attempts_gate before insert on public.quiz_attempts
  for each row execute function public.gate_round_entry();
create trigger coding_attempts_gate before insert on public.coding_attempts
  for each row execute function public.gate_round_entry();

-- Submissions: same rule for creating and changing a submission.
drop policy submissions_create on public.submissions;
create policy submissions_create on public.submissions for insert with check (
  public.owns_registration(registration_id)
  and public.can_enter_round(registration_id, round_id)
  and exists (
    select 1 from public.registrations reg
      join public.rounds r on r.event_id = reg.event_id
     where reg.id = submissions.registration_id and r.id = submissions.round_id
       and reg.status = 'approved'
       and (r.starts_at is null or r.starts_at <= now())
       and (r.ends_at is null or r.ends_at > now())
  )
);
drop policy submissions_edit on public.submissions;
create policy submissions_edit on public.submissions for update
  using (public.owns_registration(registration_id))
  with check (
    public.owns_registration(registration_id)
    and public.can_enter_round(registration_id, round_id)
    and exists (select 1 from public.rounds r where r.id = submissions.round_id and (r.ends_at is null or r.ends_at > now()))
  );

-- Publish a round's results in one step. The organizer picks who advances; every other approved person
-- still in the event for this round is marked out, whether or not they took part. People are told once.
create or replace function public.publish_round_results(p_round uuid, p_advanced uuid[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  ev uuid;
  n_adv int;
  n_out int;
begin
  select event_id into ev from public.rounds where id = p_round;
  if ev is null or not public.is_event_organizer(ev) then
    raise exception 'You cannot judge this round' using errcode = '42501';
  end if;
  with eligible as (
    select r.id from public.registrations r
     where r.event_id = ev and r.status = 'approved' and public.can_enter_round(r.id, p_round)
  ), written as (
    insert into public.round_outcomes (round_id, registration_id, outcome, decided_by, decided_at)
    select p_round, e.id,
           case when e.id = any (coalesce(p_advanced, '{}'::uuid[])) then 'advanced'::public.round_outcome else 'eliminated'::public.round_outcome end,
           auth.uid(), now()
      from eligible e
    on conflict (round_id, registration_id) do update
      set outcome = excluded.outcome, decided_by = excluded.decided_by, decided_at = excluded.decided_at
      where public.round_outcomes.outcome is distinct from excluded.outcome
    returning outcome
  )
  select count(*) filter (where outcome = 'advanced'), count(*) filter (where outcome = 'eliminated') into n_adv, n_out from written;
  perform public.log_action('round.results_published', 'round', p_round::text,
                            (select college_id from public.events where id = ev),
                            jsonb_build_object('advanced', n_adv, 'eliminated', n_out));
  return jsonb_build_object('advanced', n_adv, 'eliminated', n_out);
end $$;
revoke execute on function public.publish_round_results(uuid, uuid[]) from public, anon;
grant execute on function public.publish_round_results(uuid, uuid[]) to authenticated;
