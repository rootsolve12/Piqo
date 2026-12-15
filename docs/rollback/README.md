# Rolling back a migration

Migrations in `supabase/migrations/` are append-only. To undo one, add a new numbered migration that reverses it; never edit or delete an applied file. Dropping a table or column deletes its data, so take a backup first (Supabase dashboard, Database, Backups) and get the person's go-ahead.

Rollback SQL for the most recent migrations (30 to 35). Earlier ones were not written with a rollback; add one here before changing them.

## 30 paid events
```sql
drop function if exists public.payment_confirm(text, text, numeric);
drop function if exists public.payment_attach_order(uuid, text);
drop function if exists public.organizer_set_payment(uuid, text, text);
drop trigger if exists registrations_payment_guard on public.registrations;
drop trigger if exists registrations_payment_defaults on public.registrations;
drop function if exists public.registrations_payment_guard();
drop function if exists public.registrations_payment_defaults();
alter table public.registrations drop column paid_at, drop column amount_paid, drop column payment_id, drop column payment_order_id, drop column payment_status;
alter table public.events drop column payment_instructions, drop column fee_currency, drop column fee_amount;
```

## 31 people and profile
```sql
drop function if exists public.search_people(text, int);
alter table public.profiles drop column year_of_study;
```

## 32 mentors and incidents
```sql
drop table if exists public.platform_incidents;
drop table if exists public.mentor_requests;
```

## 33 incident trigger search path
```sql
alter function public.stamp_incident_resolved() reset search_path;
```

## 34 scheduled reports
```sql
select cron.unschedule('orin-scheduled-reports');
drop function if exists public.send_scheduled_reports(timestamptz);
drop function if exists public.set_report_schedule(uuid, text);
drop function if exists public.next_report_run(text, timestamptz);
drop index if exists public.saved_reports_due_idx;
alter table public.saved_reports drop column last_notified_at, drop column next_run_at, drop column schedule;
```

## 35 profile details
Re-apply `export_my_data()` and `delete_my_account()` from migration 29 first, then:
```sql
drop table if exists public.profile_details;
drop function if exists public.can_read_profile_details(uuid);
```

## 36 seed Indian colleges
Removes only seeded colleges that nobody uses yet.
```sql
delete from public.colleges c
 where c.country = 'India' and c.slug <> 'orin-demo-college'
   and not exists (select 1 from public.profiles p where p.college_id = c.id)
   and not exists (select 1 from public.events e where e.college_id = c.id)
   and not exists (select 1 from public.college_admin_requests r where r.college_id = c.id);
```
Review the list before running it: it also matches any India college a platform admin added by hand.

## 37 more Indian colleges
Same approach as 36: removes only seeded colleges that nobody uses yet. Run the migration 36 statement; it covers these rows too.

## 38 change my college
```sql
drop function if exists public.change_my_college(uuid);
```
Colleges that students already switched stay as they are.

## 39 portfolio usernames and featured-event details
Re-apply `public_portfolio()` from migration 27 and `export_my_data()` and `delete_my_account()` from migration 35 first, then:
```sql
drop table if exists public.portfolio_items;
drop function if exists public.portfolio_user_by_username(text);
alter table public.portfolio_settings drop column username;
```
This deletes every username and every featured-event picture, description and link. Take a backup first. Old `/p/<user id>` links keep working either way.

## 40 NPS survey
Re-apply `export_my_data()` and `delete_my_account()` from migration 39 first, then:
```sql
drop function if exists public.admin_nps_summary();
drop function if exists public.nps_dismiss();
drop function if exists public.nps_submit(int, text);
drop function if exists public.nps_can_ask();
drop table if exists public.nps_prompt_state;
drop table if exists public.nps_responses;
```
This deletes every survey answer and comment. Take a backup first.

## 41 creator reads own event
```sql
drop policy events_read on public.events;
create policy events_read on public.events for select to anon, authenticated
  using (public.can_view_event(id));
```
Rolling this back brings back the error on creating an event ("new row violates row-level security policy for table events").

## 20261215000042_quiz_question_pool

Restore the previous `quiz_payload`, `quiz_start`, `quiz_save` and `quiz_submit` from migration 16, then
`alter table public.quiz_attempts drop column question_ids, drop column option_order; alter table public.rounds drop column quiz_pick;`.
Attempts already started keep their drawn questions until the old functions replace them, so roll back only between events.

## 20261215000043_ai_grading

`drop function public.ai_grading_input(uuid), public.save_ai_evaluation(uuid, jsonb, text); alter table public.scores drop column ai_assisted; alter table public.score_drafts drop column ai_assisted; alter table public.rounds drop column ai_guidance; alter table public.events drop column ai_grading;`

## 20261215000044_quiz_lockdown

`drop function public.quiz_violation(uuid), public.quiz_enter(uuid), public.quiz_count_exit(uuid, text);` restore `quiz_payload` from migration 42, then `alter table public.quiz_attempts drop column entered_at, drop column exits, drop column ended_reason; alter table public.rounds drop column quiz_max_exits;`.

## 20261215000045_ai_reads_files

Restore `ai_grading_input` from migration 43 and the 2000-character `rounds_ai_guidance_check`. Guidance longer than 2000 characters must be shortened first.

## 20261215000046_late_registration

Restore `assert_registration_open` from migration 4 (registration only while the event is `published`).

## 20261215000047_coding_rounds

`drop table public.coding_submissions, public.coding_attempts, public.coding_tests, public.coding_problems; drop function public.coding_start(uuid), public.coding_save(uuid, uuid, text, text), public.coding_submit(uuid), public.coding_enter(uuid), public.coding_violation(uuid), public.coding_grading_input(uuid), public.coding_record_result(uuid, jsonb), public.coding_payload(public.coding_attempts), public.coding_count_exit(uuid, text); alter table public.rounds drop column coding_languages;` The `coding` value stays in `round_type` (Postgres cannot drop an enum value); change any coding rounds to another type first.

## 20261215000048_round_gating

`drop trigger quiz_attempts_gate on public.quiz_attempts; drop trigger coding_attempts_gate on public.coding_attempts; drop function public.gate_round_entry(), public.publish_round_results(uuid, uuid[]), public.can_enter_round(uuid, uuid); alter table public.rounds drop column pass_score;` Then restore `submissions_create` and `submissions_edit` from the core schema migrations (the same policies without the `can_enter_round` condition).

## 20261215000049_judges_read_submission_files

`drop policy storage_submissions_read_judges on storage.objects;` Judges can then no longer open attached files, and the AI checker cannot read them for a judge.
