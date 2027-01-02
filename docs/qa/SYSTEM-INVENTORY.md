# System inventory

Generated route and migration listings from the working tree by `node scripts/qa/inventory.mjs`. The architectural notes describe the application at the audited revision.

## Architecture

The Next.js App Router serves public pages, authenticated player pages and JSON API routes. React components manage the game interface. Supabase Auth supplies sessions, PostgreSQL stores player and game records, and server-only RPCs validate submissions and rewards. Browser storage holds a cached player snapshot and tab notifications. Vercel is the deployment platform.

## Routes

| Route | Methods | Source |
| --- | --- | --- |
| /achievements | Page | `src/app/achievements/page.tsx` |
| /api/attempts | GET, POST | `src/app/api/attempts/route.ts` |
| /api/auth/login | POST | `src/app/api/auth/login/route.ts` |
| /api/auth/logout | POST | `src/app/api/auth/logout/route.ts` |
| /api/auth/me | GET | `src/app/api/auth/me/route.ts` |
| /api/auth/register | POST | `src/app/api/auth/register/route.ts` |
| /api/auth/username | POST | `src/app/api/auth/username/route.ts` |
| /api/daily-login | GET, POST | `src/app/api/daily-login/route.ts` |
| /api/landing/player | GET | `src/app/api/landing/player/route.ts` |
| /api/leaderboard | GET | `src/app/api/leaderboard/route.ts` |
| /api/matching/preload | POST | `src/app/api/matching/preload/route.ts` |
| /api/matching | PATCH, POST | `src/app/api/matching/route.ts` |
| /api/questions | GET, POST | `src/app/api/questions/route.ts` |
| /api/quests | GET | `src/app/api/quests/route.ts` |
| /api/quiz/preload | POST | `src/app/api/quiz/preload/route.ts` |
| /api/quiz | PATCH, GET, POST | `src/app/api/quiz/route.ts` |
| /api/user/history | GET | `src/app/api/user/history/route.ts` |
| /api/user/profile | PATCH | `src/app/api/user/profile/route.ts` |
| /api/user | GET, PATCH | `src/app/api/user/route.ts` |
| /daily | Page | `src/app/daily/page.tsx` |
| /dashboard | Page | `src/app/dashboard/page.tsx` |
| /history | Page | `src/app/history/page.tsx` |
| /leaderboard | Page | `src/app/leaderboard/page.tsx` |
| /levels | Page | `src/app/levels/page.tsx` |
| /login | Page | `src/app/login/page.tsx` |
| /matching | Page | `src/app/matching/page.tsx` |
| / | Page | `src/app/page.tsx` |
| /quiz | Page | `src/app/quiz/page.tsx` |
| /register | Page | `src/app/register/page.tsx` |
| /settings | Page | `src/app/settings/page.tsx` |

## Data and operations

Core data includes profiles, user stats, questions, fixed levels, game rounds, session and answer records, quest progress and rewards, achievements, and daily login claims. Game writes use validated server routes and PostgreSQL functions. Read-only hosted catalog checks are described in the database audit.

### Migration files

- supabase/migrations/001_initial_schema.sql
- supabase/migrations/002_rls_policies.sql
- supabase/migrations/003_seed_data.sql
- supabase/migrations/004_xp_transactions_and_rpc.sql
- supabase/migrations/005_leaderboard_and_anticheat.sql
- supabase/migrations/006_verified_game_rounds.sql
- supabase/migrations/007_quest_progression.sql
- supabase/migrations/20261226092107_resumable_quest_attempts.sql
- supabase/migrations/20261226114102_fix_stale_quest_resumes.sql
- supabase/migrations/20261227040245_profile_avatar_validation.sql
- supabase/migrations/20261227041926_require_embedded_profile_avatars.sql
- supabase/migrations/20261227043742_efficient_quest_question_sampling.sql
- supabase/migrations/20270101084808_canonical_profile_usernames.sql
- supabase/migrations/20270101100548_report_first_quest_unlock.sql
- supabase/migrations/20270101111727_fixed_quest_levels.sql
- supabase/migrations/20270101120218_sync_current_quest_levels.sql
- supabase/migrations/20270101125526_matching_hearts.sql
- supabase/migrations/20270101125552_matching_hearts_legacy_clients.sql
- supabase/migrations/20270101133622_daily_login_rewards.sql
- supabase/migrations/20270102043245_harden_security_definers.sql
- supabase/migrations/20270102043316_include_daily_login_leaderboard.sql

### Runtime environment variable names

Values are deliberately excluded. Public Supabase variables are available to the browser. Service-role credentials must remain server-side.

- NEXT_PUBLIC_SUPABASE_ANON_KEY
- NEXT_PUBLIC_SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
- VERCEL

## External dependencies

- Supabase Auth and PostgreSQL for identity and data.
- Vercel for hosting and builds.
- Next.js font fetching during builds when fonts are not cached.
- Playwright, Vitest, pgTAP and k6 for the QA workflows.
