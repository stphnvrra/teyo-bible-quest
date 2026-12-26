# Bible Quest experience upgrade

## Experience

- Quiz explanations remain visible until the player chooses to continue, with a three-second reading timer.
- Correct answers receive server-confirmed XP immediately. The game header shows the current mode, level, XP and progress. Reduced-motion preferences disable flying coins.
- Registration introduces Scripture topics and five scenes from the life of Jesus, followed by profile setup, account creation and a welcome screen.
- The quest map provides five persistent levels for Trivia, Match Pairs, Daily Challenge and Practice Mistakes.
- The leaderboard includes all eligible non-admin players, with a podium, paginated rankings and the current player's position. Weekly and monthly views cover rolling 7- and 30-day periods.

## Rules

Quiz levels require 80% correct. Matching requires every pair. Trivia uses ten questions and matching uses six pairs. Practice Mistakes uses the player's available incorrect answers. Daily challenges can be completed once per UTC day, so the next daily level becomes playable on a later day.

Correct answers award 10 XP once per question, mode and level. Daily question rewards also include the UTC date. Matching rewards each distinct pair once per mode and level. A perfect quiz awards a one-time 50 XP bonus per level, a completed matching level awards a one-time 50 XP bonus, and a daily completion awards 25 XP per UTC day. Achievements retain their existing rewards. Incorrect answers award zero XP. Replays preserve unlocks and cannot repeat the same rewards.

The server validates round ownership, answers and level access. Reward keys and amounts are stored atomically with player balances. Historical session XP is copied into the period-ranking ledger during migration. Historical administrative balance adjustments remain reflected in all-time totals.

## Important files

- `supabase/migrations/007_quest_progression.sql` contains progression, reward ledger, question selection, leaderboard and profile changes.
- `src/app/api/quiz/preload/route.ts`, `src/app/api/matching/preload/route.ts` and `src/lib/game/server.ts` handle trusted game requests.
- `src/app/levels/page.tsx`, `src/app/quiz/page.tsx` and `src/app/matching/page.tsx` provide gameplay and progression.
- `src/components/game/` contains the introduction, timer, XP display and unlock animation.
- `src/app/register/page.tsx` and `src/app/api/auth/register/route.ts` handle onboarding and signup.
- `src/app/leaderboard/page.tsx` and `src/app/api/leaderboard/route.ts` handle rankings.
- `supabase/tests/quest_progression.sql` and `supabase/tests/game_action.sql` contain rollback-only database checks.

## Configuration and release

The application continues to use `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key out of public environment variables.

Rehearse migration 007 against a disposable copy of the schema after migration 006. Back up the target database and confirm migration history before applying it. Apply the database migration before deploying the matching application version. Existing balances and achievements are preserved, and players start at level 1 unless they have an unfinished round. Existing profiles are marked as having completed onboarding. Leaderboard participation becomes automatic.

The migration creates indexes and backfills historical rewards. Schedule the migration according to database load. Rollback requires restoring compatible application and database functions together. Preserve the new reward and progress records if reverting the app, and reconcile any rewards earned after the migration before restoring a backup.

No production migration or deployment is part of the local verification. A Vercel preview can be verified against a separately migrated Supabase staging project before any authorized production release.

## Verification

Run `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. Run both SQL test files as the database owner against a disposable migrated database. The local rehearsal and mobile browser flow used an isolated PostgreSQL database and a local Auth and REST fixture.
