-- Labelled demo content for ONE student account, so every page shows how its feature works.
-- Not a migration: run it by hand (Supabase SQL editor or MCP execute_sql) after replacing {{student_email}}.
-- Everything is marked "[Demo]" or "Sample", uses no real people, brands or figures, and every row id starts
-- with de000000- so supabase/demo/student-demo-remove.sql can delete it all.
-- Safe to run twice: rows that exist are skipped.
do $seed$
declare
  v_email text := '{{student_email}}';
  v_stu uuid;
  v_stu_college uuid;
  v_org uuid;            -- an existing organizer account that owns the demo events
  v_demo_college uuid := (select id from public.colleges where slug = 'orin-demo-college');
  d record;
begin
  select u.id, p.college_id into v_stu, v_stu_college
    from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = lower(v_email);
  if v_stu is null then raise exception 'No account for that email'; end if;
  select id into v_org from public.profiles where role = 'organizer' order by created_at limit 1;
  if v_org is null or v_demo_college is null then raise exception 'Need an organizer and the Orin Demo College'; end if;

  -- Some table triggers check auth.uid(), so act as the student for this transaction.
  perform set_config('request.jwt.claim.sub', v_stu::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_stu::text)::text, true);

  create or replace function pg_temp.d(n int) returns uuid language sql immutable as
    $f$ select ('de000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $f$;

  -- Events (ids 1-5) ------------------------------------------------------------------------
  insert into public.events (id, college_id, created_by, title, summary, category, mode, venue, starts_at, ends_at,
    registration_opens_at, registration_closes_at, team_min, team_max, capacity, status, about_text, theme_tracks,
    details, contacts, rewards, about_host, skills, fee_amount, payment_instructions, published_at)
  values
  (pg_temp.d(1), v_demo_college, v_org, '[Demo] Campus Hack Sprint', 'Sample finished hackathon: shows rounds, scores, results and a winner certificate.', 'Hackathon', 'hybrid', 'Sample Auditorium (demo venue)',
    now() - interval '40 days', now() - interval '38 days', now() - interval '70 days', now() - interval '45 days', 1, 4, 200, 'completed',
    'This is demo content. It shows how a finished multi-round event looks to a student: registration, three rounds, scores and a certificate.',
    '[{"title":"Campus tools","description":"Sample track: apps that make campus life easier."},{"title":"Open innovation","description":"Sample track: anything else."}]',
    '{"eligibility":"Sample: open to all students.","rules":"Sample rules: teams of up to four. Original work only.","schedule":"Sample schedule: Day 1 ideas, Day 2 build, Day 3 demos.","faqs":[{"question":"Is this a real event?","answer":"No. It is demo content that shows how an event page works."}]}',
    '[{"name":"Sample Organizer","role":"Event lead (demo)"}]',
    '[{"title":"Winner","description":"Sample reward text. Real events list their own prizes."},{"title":"Runner-up","description":"Sample reward text."}]',
    'Demo host. Real events describe their organizing club or department here.', '{React,Python,UI design}', null, null, now() - interval '70 days'),
  (pg_temp.d(2), v_demo_college, v_org, '[Demo] AI Design Challenge', 'Sample live event: one round is open right now, so you can try the quiz and the submission flow.', 'Design', 'online', null,
    now() - interval '3 days', now() + interval '10 days', now() - interval '20 days', now() - interval '4 days', 1, 3, 150, 'in_progress',
    'This is demo content. It shows an event in progress: an earlier round is decided, a quiz is open, a presentation round is coming.',
    '[{"title":"Interfaces for learning","description":"Sample track."}]',
    '{"eligibility":"Sample: open to all years.","rules":"Sample rules: one submission per team.","schedule":"Sample: idea round, online quiz, final presentation.","faqs":[{"question":"Can I still join?","answer":"Demo answer. Registration closes when the event starts."}]}',
    '[{"name":"Sample Organizer","role":"Event lead (demo)"}]', '[{"title":"Top team","description":"Sample reward text."}]',
    'Demo host.', '{UI design,Product thinking}', null, null, now() - interval '20 days'),
  (pg_temp.d(3), v_demo_college, v_org, '[Demo] Open Mic and Showcase', 'Sample upcoming event with registration open. Your registration shows as waiting for approval.', 'Cultural', 'offline', 'Sample Hall (demo venue)',
    now() + interval '12 days', now() + interval '12 days 4 hours', now() - interval '2 days', now() + interval '8 days', 1, 1, 80, 'published',
    'This is demo content. It shows an upcoming event where your registration is pending the organizer.',
    '[]', '{"eligibility":"Sample: open to all students.","rules":"Sample: five minutes per act."}', '[{"name":"Sample Organizer","role":"Event lead (demo)"}]', '[]',
    'Demo host.', '{Public speaking}', null, null, now() - interval '2 days'),
  (pg_temp.d(4), v_demo_college, v_org, '[Demo] Robotics Workshop (paid)', 'Sample paid event: use it to see the fee, the register button and the payment step.', 'Workshop', 'offline', 'Sample Lab (demo venue)',
    now() + interval '20 days', now() + interval '21 days', now() - interval '1 day', now() + interval '15 days', 1, 2, 40, 'published',
    'This is demo content. The fee is a sample amount; real payment needs the organizer''s payment setup.',
    '[]', '{"eligibility":"Sample: first and second years.","rules":"Sample: bring a laptop."}', '[{"name":"Sample Organizer","role":"Event lead (demo)"}]', '[]',
    'Demo host.', '{Robotics,Electronics}', 199, 'Sample instructions: pay online when registering.', now() - interval '1 day'),
  (pg_temp.d(5), v_demo_college, v_org, '[Demo] Code Relay', 'Sample finished event with a participation certificate.', 'Coding', 'online', null,
    now() - interval '120 days', now() - interval '119 days', now() - interval '150 days', now() - interval '125 days', 1, 2, 100, 'completed',
    'This is demo content. An older event you took part in.', '[]', '{"eligibility":"Sample."}', '[]', '[]', 'Demo host.', '{Algorithms,Python}', null, null, now() - interval '150 days')
  on conflict (id) do nothing;

  -- Rounds (ids 11-13 event 1, 21-23 event 2, 31 event 3, 41 event 4, 51 event 5) ----------------
  insert into public.rounds (id, event_id, name, type, starts_at, ends_at, instructions, cutoff, position, rubric, quiz_minutes) values
  (pg_temp.d(11), pg_temp.d(1), 'Idea submission', 'submission', now() - interval '60 days', now() - interval '45 days', 'Sample: describe your idea in a few lines and add a link.', null, 1, '[{"name":"Innovation","max":10},{"name":"Feasibility","max":10}]', null),
  (pg_temp.d(12), pg_temp.d(1), 'Online quiz', 'quiz', now() - interval '44 days', now() - interval '42 days', 'Sample quiz.', null, 2, '[]', 15),
  (pg_temp.d(13), pg_temp.d(1), 'Final demo', 'presentation', now() - interval '39 days', now() - interval '38 days', 'Sample: five-minute demo.', null, 3, '[{"name":"Impact","max":10},{"name":"Delivery","max":10}]', null),
  (pg_temp.d(21), pg_temp.d(2), 'Idea submission', 'submission', now() - interval '15 days', now() - interval '4 days', 'Sample: submit your concept.', null, 1, '[{"name":"Originality","max":10},{"name":"Clarity","max":10}]', null),
  (pg_temp.d(22), pg_temp.d(2), 'Online quiz', 'quiz', now() - interval '1 hour', now() + interval '3 days', 'Sample quiz. You can try it now.', null, 2, '[]', 10),
  (pg_temp.d(23), pg_temp.d(2), 'Final presentation', 'presentation', now() + interval '8 days', now() + interval '9 days', 'Sample: present to the panel.', null, 3, '[{"name":"Impact","max":10},{"name":"Delivery","max":10}]', null),
  (pg_temp.d(31), pg_temp.d(3), 'Performance slots', 'other', now() + interval '12 days', now() + interval '12 days 4 hours', 'Sample: arrive 30 minutes early.', null, 1, '[]', null),
  (pg_temp.d(41), pg_temp.d(4), 'Workshop day', 'offline', now() + interval '20 days', now() + interval '21 days', 'Sample: bring a laptop.', null, 1, '[]', null),
  (pg_temp.d(51), pg_temp.d(5), 'Idea submission', 'submission', now() - interval '140 days', now() - interval '125 days', 'Sample.', null, 1, '[]', null)
  on conflict (id) do nothing;

  insert into public.quiz_questions (id, round_id, position, prompt, options, correct_index, marks) values
  (pg_temp.d(101), pg_temp.d(12), 1, 'Sample question: which of these is a JavaScript framework?', '["React","Postgres","Nginx","Linux"]', 0, 1),
  (pg_temp.d(102), pg_temp.d(12), 2, 'Sample question: what does a primary key do?', '["Encrypts a row","Identifies a row","Sorts a table","Backs up a table"]', 1, 1),
  (pg_temp.d(103), pg_temp.d(12), 3, 'Sample question: which HTTP status means not found?', '["200","301","404","500"]', 2, 1),
  (pg_temp.d(111), pg_temp.d(22), 1, 'Sample question: what is a wireframe?', '["A rough layout sketch","A finished logo","A database","A test"]', 0, 1),
  (pg_temp.d(112), pg_temp.d(22), 2, 'Sample question: why test a design with users?', '["To find problems early","To save paper","To pick colours","No reason"]', 0, 1)
  on conflict (id) do nothing;

  -- Team for event 1, with the student as leader -------------------------------------------------
  insert into public.teams (id, event_id, name, leader_id) values (pg_temp.d(201), pg_temp.d(1), '[Demo] Byte Builders', v_stu) on conflict (id) do nothing;
  insert into public.team_members (team_id, user_id) values (pg_temp.d(201), v_stu) on conflict do nothing;

  -- Registrations (ids 301-305) ---------------------------------------------------------------------
  insert into public.registrations (id, event_id, user_id, team_id, status, checked_in_at) values
  (pg_temp.d(301), pg_temp.d(1), v_stu, pg_temp.d(201), 'approved', now() - interval '40 days'),
  (pg_temp.d(302), pg_temp.d(2), v_stu, null, 'approved', null),
  (pg_temp.d(303), pg_temp.d(3), v_stu, null, 'pending', null),
  (pg_temp.d(305), pg_temp.d(5), v_stu, null, 'approved', now() - interval '120 days')
  on conflict (id) do nothing;

  -- Judge, submissions, scores, outcomes, quiz attempt --------------------------------------------
  insert into public.event_judges (event_id, user_id, status) values (pg_temp.d(1), v_org, 'accepted'), (pg_temp.d(2), v_org, 'accepted') on conflict do nothing;
  insert into public.submissions (id, round_id, registration_id, content, links, submitted_at) values
  (pg_temp.d(401), pg_temp.d(11), pg_temp.d(301), 'Sample submission: CampusMap, a demo app that helps new students find rooms.', '[{"label":"Sample link","url":"https://example.com/demo"}]', now() - interval '46 days'),
  (pg_temp.d(402), pg_temp.d(21), pg_temp.d(302), 'Sample submission: a demo concept for a revision planner.', '[]', now() - interval '5 days'),
  (pg_temp.d(405), pg_temp.d(51), pg_temp.d(305), 'Sample submission for an older event.', '[]', now() - interval '130 days')
  on conflict (id) do nothing;
  insert into public.scores (id, submission_id, judge_id, criteria, total, comment) values
  (pg_temp.d(411), pg_temp.d(401), v_org, '{"Innovation":9,"Feasibility":8}', 17, 'Sample feedback: a clear idea with a realistic plan.'),
  (pg_temp.d(412), pg_temp.d(402), v_org, '{"Originality":7,"Clarity":8}', 15, 'Sample feedback: good clarity; push the originality further.')
  on conflict (id) do nothing;
  insert into public.round_outcomes (round_id, registration_id, outcome, decided_by, decided_at) values
  (pg_temp.d(11), pg_temp.d(301), 'advanced', v_org, now() - interval '44 days'),
  (pg_temp.d(12), pg_temp.d(301), 'advanced', v_org, now() - interval '41 days'),
  (pg_temp.d(13), pg_temp.d(301), 'advanced', v_org, now() - interval '38 days'),
  (pg_temp.d(21), pg_temp.d(302), 'advanced', v_org, now() - interval '3 days')
  on conflict do nothing;
  insert into public.quiz_attempts (id, round_id, registration_id, started_at, deadline, answers, submitted_at, score, max_score) values
  (pg_temp.d(421), pg_temp.d(12), pg_temp.d(301), now() - interval '43 days', now() - interval '43 days' + interval '15 minutes', '{}', now() - interval '43 days' + interval '9 minutes', 2, 3)
  on conflict (id) do nothing;

  -- Certificates ----------------------------------------------------------------------------------
  insert into public.certificates (id, event_id, user_id, kind, title, issued_by, issued_at) values
  (pg_temp.d(501), pg_temp.d(1), v_stu, 'winner', 'Winner, [Demo] Campus Hack Sprint', v_org, now() - interval '37 days'),
  (pg_temp.d(502), pg_temp.d(5), v_stu, 'participation', 'Participation, [Demo] Code Relay', v_org, now() - interval '118 days')
  on conflict (id) do nothing;

  -- Team workspace: messages, tasks, project ---------------------------------------------------
  insert into public.team_messages (id, team_id, channel_id, author_id, body)
    select pg_temp.d(601), pg_temp.d(201), c.id, v_stu, 'Sample message: welcome to the team channel. Use it to plan, share links and files.'
    from public.team_channels c where c.team_id = pg_temp.d(201) order by c.created_at limit 1
  on conflict (id) do nothing;
  insert into public.team_tasks (id, team_id, title, notes, status, priority, assignee_id, due_on, created_by) values
  (pg_temp.d(611), pg_temp.d(201), 'Sample task: sketch the home screen', 'A to-do you can drag between columns.', 'done', 'medium', v_stu, current_date - 41, v_stu),
  (pg_temp.d(612), pg_temp.d(201), 'Sample task: write the demo script', null, 'in_progress', 'high', v_stu, current_date + 3, v_stu),
  (pg_temp.d(613), pg_temp.d(201), 'Sample task: record a backup video', null, 'todo', 'low', null, current_date + 6, v_stu)
  on conflict (id) do nothing;
  insert into public.projects (id, owner_id, team_id, event_id, name, pitch, description, track, skills)
  values (pg_temp.d(621), v_stu, pg_temp.d(201), pg_temp.d(1), '[Demo] CampusMap', 'Sample project: find any room on campus fast.', 'Demo project shown in Project Studio. Real projects hold versions, files and a repo link.', 'Campus tools', '{React,UI design}')
  on conflict (id) do nothing;

  -- Announcements, saved, watchlist, recently viewed -----------------------------------------
  insert into public.announcements (id, event_id, author_id, title, body) values
  (pg_temp.d(701), pg_temp.d(2), v_org, 'Sample announcement: quiz is open', 'Organizers post updates like this one. Registered students also get a notification.'),
  (pg_temp.d(702), pg_temp.d(1), v_org, 'Sample announcement: results are out', 'Demo text for a finished event.')
  on conflict (id) do nothing;
  insert into public.saved_lists (id, user_id, name) values (pg_temp.d(711), v_stu, '[Demo] Weekend picks') on conflict (id) do nothing;
  insert into public.saved_list_items (list_id, event_id) values (pg_temp.d(711), pg_temp.d(3)), (pg_temp.d(711), pg_temp.d(4)) on conflict do nothing;
  insert into public.watchlist (user_id, event_id) values (v_stu, pg_temp.d(4)) on conflict do nothing;
  insert into public.recently_viewed (user_id, event_id) values (v_stu, pg_temp.d(3)), (v_stu, pg_temp.d(4)) on conflict do nothing;

  -- Achievements (verified by the organizer account for the demo), mentor, circle, careers, support
  insert into public.achievements (id, user_id, title, kind, issuer, achieved_on, details, status, reviewed_by, reviewed_at) values
  (pg_temp.d(801), v_stu, '[Demo] Sample achievement: inter-college quiz finalist', 'competition', 'Sample issuer', current_date - 200, 'Demo entry that shows a verified achievement.', 'verified', v_org, now() - interval '190 days'),
  (pg_temp.d(802), v_stu, '[Demo] Sample achievement: merit scholarship', 'scholarship', 'Sample issuer', current_date - 90, 'Demo entry waiting for college review.', 'pending', null, null)
  on conflict (id) do nothing;
  insert into public.mentor_requests (id, requester_id, college_id, event_id, topic, message, status, mentor_id, answer, answered_at) values
  (pg_temp.d(811), v_stu, v_stu_college, pg_temp.d(2), '[Demo] How do I structure my pitch?', 'Sample question: I have five minutes to present a design idea. How should I split the time?', 'answered', v_org, 'Sample answer: spend one minute on the problem, two on the idea, one on a demo and one on what happens next.', now() - interval '1 day')
  on conflict (id) do nothing;
  insert into public.circles (id, name, description, college_id, created_by) values
  (pg_temp.d(821), '[Demo] Campus Coders', 'Sample circle: a place to ask questions and share write-ups with your college.', v_stu_college, v_org) on conflict (id) do nothing;
  insert into public.circle_members (circle_id, user_id) values (pg_temp.d(821), v_stu) on conflict do nothing;
  insert into public.circle_posts (id, circle_id, author_id, kind, title, body) values
  (pg_temp.d(822), pg_temp.d(821), v_stu, 'question', '[Demo] Which language should I learn first?', 'Sample post: I am in my first year and want to join a hackathon. Where should I start?'),
  (pg_temp.d(823), pg_temp.d(821), v_org, 'writeup', '[Demo] What we learned at our first hackathon', 'Sample write-up. Real members share what worked, what did not and what to try next.')
  on conflict (id) do nothing;
  insert into public.opportunities (id, posted_by, event_id, title, company, location, kind, duration, compensation, description, skills) values
  (pg_temp.d(831), v_org, pg_temp.d(1), '[Demo] Sample internship: frontend', 'Sample Company (demo)', 'Remote', 'internship', '8 weeks', 'Sample stipend', 'Demo listing. It shows how Career Bridge matches your verified skills to openings.', '{React,UI design}'),
  (pg_temp.d(832), v_org, null, '[Demo] Sample research role', 'Sample Lab (demo)', 'Chennai', 'research', '3 months', 'Sample', 'Demo listing.', '{Python}')
  on conflict (id) do nothing;
  insert into public.applications (id, opportunity_id, user_id, status, note) values
  (pg_temp.d(841), pg_temp.d(831), v_stu, 'shortlisted', 'Sample application note.') on conflict (id) do nothing;
  insert into public.support_tickets (id, user_id, category, subject, status) values
  (pg_temp.d(851), v_stu, 'certificate', '[Demo] Sample question about my certificate', 'resolved') on conflict (id) do nothing;
  insert into public.support_messages (id, ticket_id, author_id, body, is_staff) values
  (pg_temp.d(852), pg_temp.d(851), v_stu, 'Sample message: where can I download my certificate?', false),
  (pg_temp.d(853), pg_temp.d(851), v_org, 'Sample reply: open Certificates, pick the event and choose Download.', true)
  on conflict (id) do nothing;

  -- Portfolio look; profile text only where the student left it empty
  insert into public.portfolio_settings (user_id, visibility, theme, featured)
  values (v_stu, 'public', 'iris', array[pg_temp.d(1), pg_temp.d(5)]) on conflict (user_id) do nothing;
  update public.profiles set
    headline = coalesce(headline, 'Demo profile: engineering student who builds campus tools'),
    bio = coalesce(bio, 'Demo bio. This text shows how your about section reads; edit it from Edit profile.'),
    skills = case when cardinality(skills) = 0 then '{React,Python,UI design}' else skills end
  where id = v_stu;

  insert into public.notifications (id, user_id, type, title, body, link) values
  (pg_temp.d(901), v_stu, 'announcement', 'Sample notification: welcome to the demo', 'Everything marked [Demo] is sample content that shows how a feature works.', '/inbox')
  on conflict (id) do nothing;
end
$seed$;
