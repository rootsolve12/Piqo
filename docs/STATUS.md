# Orin build status

## How the work is stacked

Every pull request is based on the one before it. Merge them in order, oldest first, or merge the top one into `main` after reviewing the chain.

| Range | What it covers |
| --- | --- |
| #1 to #6 | Foundation, student, organizer, college admin and super admin features |
| #7 to #14 | Atlas design system and student screens |
| #15 to #18 | Organizer, evaluator, college and admin screens |
| #19 | System states, Terms and Privacy drafts, unsaved-changes guard |
| #20 to #30, #32, #33 | Native Android app (Kotlin, Jetpack Compose) |
| #31 | Printable organizer impact report |

## Set up

1. Web: copy `.env.example` to `.env` and fill in the Supabase URL and publishable key. Run `npm ci`, then `npm run dev`.
2. Database: run every file in `supabase/migrations/` in order in the Supabase SQL editor. Only migration 01 has been applied to the live project so far.
3. Android: set `supabaseUrl` and `supabaseKey` in `android/gradle.properties` (or pass `-P`), then run `./gradlew assembleDebug` from `android/`.

## What has been checked

- Web: typecheck, lint, unit tests and build run in CI on every pull request.
- Database: every rule has a SQL test run in CI against Postgres 16.
- Android: CI builds the debug APK, runs lint and JVM unit tests. **It has not been run on a device or emulator.**
- The live Supabase project has not been verified or run through the security advisors, because migrations 02 onward are not applied yet.

## Not built

- Mentor queue and the coding assessment (needs a backend design)
- Certificate designer, departments, campus network, academic achievements
- Report builder beyond CSV, trust centre and incidents, system health, feature flags, notification config
- Account-suspended and scheduled-maintenance pages
- Android: file uploads, team workspace details, replies and votes in circles, Google sign-in
- Terms and Privacy text is placeholder and needs legal review
- The six judging rubric factors are still the atlas defaults and need your confirmation
