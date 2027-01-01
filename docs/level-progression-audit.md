# Level progression audit

## Findings and fix

Game progression is independent of the player's XP level. `quest_progress` records passes by user, mode and level. `quest_overview` derives the playable level for each mode, and `game_rounds` stores the level and immutable payload for an attempt. The game header must display the returned attempt level.

Two paths could lead to Level 1. The older overview and Home selection could surface an unfinished replay of an older level, even when the mode had advanced. Separately, bare `/quiz` and `/matching` links defaulted to 1 in the page and preload API. The latter was reproduced in route tests before the fix. The current overview filters stale attempts and Home checks the mode and level. Bare links now resolve the user's mode level through the server, and the header uses the validated session level. Explicit replay links retain their selected level.

The connected Supabase project was inspected read-only. Published quiz levels contained 10 items each and matching levels contained 6 pairs each. The audit found no gaps in passed predecessors. Some older open rounds remained in storage after advancement and were excluded from current Home actions. Existing rounds and progress were preserved.

| Scenario | Before | After |
| --- | --- | --- |
| Home level | Saved mode level could be shown alongside a stale action | Mode level and selected attempt agree |
| Game header | Could show Level 1 | Active session level |
| Question or pair set | Could come from Level 1 on bare links | Published set for the resolved level |
| Resume | Could select an older open round | Current-level attempt and saved answers |
| Retry | Could fall back to the default | Same failed level and fixed content |
| Next unlocked level | Could diverge from the next entry point | Passed level plus one, within published limits |
| Saved progress | Stored by mode and level | Preserved, with server-side authorization |

## Changes

Frontend and backend changes include `src/app/quiz/page.tsx`, `src/app/matching/page.tsx`, both `src/app/api/*/preload/route.ts` handlers, `src/lib/game/current-level.ts`, `src/lib/game/level-parameter.ts` and `src/lib/game/serialize-attempt.ts`. The game frame now shows a neutral loading level and guards against displaying a prior request while a new one loads. Invalid level links show a recovery screen. History now omits the unused difficulty filter and uses responsive cards and clearer round details in `src/app/history/` and `src/app/api/user/history/route.ts`.

The existing `20270101120218_sync_current_quest_levels.sql` migration is already present in the connected project. No new production migration was necessary for the bare-link fix. No production writes, resets, or deletions were made in this audit. Other pre-existing workspace changes are retained.

## Database and security

The connected project was checked for published assignments, progress consistency, `quest_overview`, `quest_start`, `quest_find`, `quest_resume_core`, `quest_action`, relevant policies, grants, migration history and available logs. Internal game RPCs and answer snapshots are restricted from client roles. The local integration runner applies the migration chain to a disposable PostgreSQL cluster and verifies locked levels, fixed content, retries, independent modes, XP idempotency, account isolation and concurrent starts and answers.

The runner also supports pgTAP through an installed extension or `PGTAP_SQL` pointing to a generated pgTAP SQL file. The pgTAP assertions run in `supabase/tests/fixed_levels_pgtap.sql`.

The local run passed all 10 pgTAP assertions and the SQL integration, RLS and concurrent submission checks. The integration fixtures cover Level 3 failure at 7/10, passing at 8/10, independent matching progression, and Level 10 to 11 for both modes. The generated pgTAP SQL was version 1.3.3 and the local PostgreSQL version was 16.14.

## Verification

- TypeScript passed.
- ESLint passed with 28 warnings and no errors.
- Vitest passed 208 tests across 38 files.
- The isolated Next.js production build and compiled CSS checks passed.
- Playwright passed all 40 tests. Coverage includes the requested widths of 360, 390, 768, 1024, 1366 and 1920 pixels, plus navigation, refresh, retry and account isolation fixtures.
- Earlier browser runs exposed timing-sensitive loading assertions and duplicate hidden streamed sections. The tests now use a controlled response gate and visible section selectors. The full rerun passed.

## Browser evidence

Playwright uses controlled API fixtures for the browser flow. The separate PostgreSQL tests exercise real SQL. Browser screenshots are available under `docs/screenshots/fixed-levels/`.

- [Home Level 3](screenshots/fixed-levels/level-3-home.png)
- [Bible Trivia Level 3](screenshots/fixed-levels/level-3-trivia.png)
- [Match Pairs Level 3](screenshots/fixed-levels/level-3-matching.png)
- [Failed Level 3](screenshots/fixed-levels/level-3-failed.png)
- [Retry Level 3](screenshots/fixed-levels/level-3-retry.png)
- [Next Level 4](screenshots/fixed-levels/level-4-trivia.png)

## Release and recovery

The new application changes remain on `feature/biblical-visual-redesign`. No push, merge or deployment was performed for this audit. A release requires the repository's separate approvals. If a release regresses, revert the application commit through the normal release process. Preserve the fixed assignments and user progress; investigate affected attempts before any data repair.
