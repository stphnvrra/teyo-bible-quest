# Release verification

## Local concurrency check

Use a local Supabase instance or isolated test project. Configure the local server with its test URL and keys, and seed approved questions. Do not point the server at production. Create ten disposable accounts in that environment. Store a private JSON array of objects with `username` and `password` fields outside the repository.

Install the Playwright Chromium browser with `npx playwright install chromium`. Start the application locally, then run

```sh
CONFIRM_LOCAL_TEST_DATABASE=1 GAME_TEST_ACCOUNTS_FILE=/private/tmp/game-test-accounts.json node scripts/load-game.mjs
```

Set `GAME_TEST_URL` if the local server uses a different port. The script starts ten independent browser contexts at phone width, logs in, plays quiz questions and visits matching, rankings and history. It reports API response failures and latency percentiles. It requires an isolated database confirmation and rejects nonlocal application URLs. The confirmation is an operator assertion and cannot verify the server's database configuration.

Run a separate full round through matching and quiz completion, including retry and duplicate submission cases. Verify recorded scores and XP directly in the disposable database. Test access with two different accounts. Review browser console errors and screenshots at 320, 375, 390 and 768 pixels. Record results before release.

## Monthly budget worksheet

Measure actual API calls per session and response bytes in the local run. Multiply by daily active players, sessions per player per day and days per month. For example, 10 daily players × 3 sessions × 30 days = 900 sessions. If each session uses 15 API calls, that is 13,500 calls before login, navigation, retries and asset traffic. This is an illustrative estimate, not a measured quota.

Compare measured transfer, function CPU, invocations, database size, egress, authentication usage and image delivery with the current Vercel and Supabase free plan dashboards. Account for usage shared with other projects. Monitor usage during rollout. Keep paid features disabled and stop rollout if available headroom is insufficient.

## Release checklist

- Run type checking, lint, unit tests, question validation and the production build.
- Exercise all routes and controls on mobile and desktop, including loading, errors, keyboard access and reduced motion.
- Test migrations on a copy of the deployed schema and verify recovery steps. Review grants, RLS, account isolation and XP idempotency.
- Record actual concurrency results, resource usage, tested environment and remaining issues.
- Review deployment configuration and rollback target before release. Monitor errors, latency and quota consumption after deployment.

## Verification performed

- TypeScript, ESLint (errors), 46 Vitest tests and validation of 2,448 question records passed.
- The webpack production build passed. The installed Next.js version still warns about the middleware convention.
- A fresh isolated PostgreSQL 16 instance with a mock Supabase auth schema applied the complete migration chain. The rollback-only gameplay test passed. Ten concurrent SQL players each submitted duplicate answers and completions. Each retained one correct answer, one question and one completed quiz, with 210 XP including achievement bonuses.
- The local browser checked landing, login password visibility and registration at 320, 375, 390, 768 and 1440 pixels. No document horizontal overflow was observed. A missing web manifest was found and added.
- Ten concurrent Chromium contexts completed quiz and matching against the local production build, an auth protocol stub and isolated PostgreSQL. The run took 20.7 seconds with 291 API responses, zero failed responses, p50 232 ms and p95 439 ms. All ten players had completed quiz and matching records. These timings do not establish Vercel or Supabase capacity.
- The authenticated 390 pixel browser check visited dashboard, daily, achievements, history, leaderboard and settings, clicked history and settings tabs, and found no horizontal overflow or page errors.
- Real Supabase Auth and hosted network behavior still need staging verification. No load was sent to the production project.
- Production migrations, question import and deployment were not performed.
- A disposable local account also completed registration, password-confirmed deletion and logout in Chromium against the auth stub. Sound preview buttons were exercised. This does not replace a real Supabase Auth staging check.
