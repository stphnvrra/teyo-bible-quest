# Launch audit

## Decision

**Production migrations applied. Application deployment and manual launch checks remain open.** The approved production-only procedure used a scoped snapshot and a disposable rehearsal. No full production backup or staging branch was verified. Hosted sign-in and role-isolation tests with dedicated accounts remain unverified.

## January 2 verification

- The production alias last resolved to READY commit `809816e`. Before deployment, landing, login and registration returned 200, and the dashboard redirected to login. The new health endpoint and image worker returned 404. The new CSP was not yet deployed.
- GitHub CI passed on `eb6d2fa` after fixing the centered game header and scoping the navigation test to visible elements.
- Supabase recorded all five approved migrations at versions `20270102043245` through `20270102043332`. Local filenames now match the recorded versions.
- Hosted postflight found zero null claim timestamps, 114 matching feedback records with zero source mismatches, three corrected quiz items and valid published levels. Anonymous ranking execution and direct authenticated scoring writes were denied. Authenticated ranking execution was allowed.
- The security advisor now reports intentional executable definers for `is_admin`, guarded `admin_adjust_xp` and the ranking RPCs. Eight RLS-enabled tables have no policies and remain server-owned. Leaked-password protection remains disabled. No billing changes were made. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)
- The scoped snapshot covered 54 source records, 20 levels and 124 published items. The five migrations passed a disposable PostgreSQL rehearsal, including existing-round preservation and new matching feedback. The snapshot is not a full database backup.
- Manual screen-reader, browser zoom and physical-device checks remain open.

## Product decisions

- Registration uses a username and password. The app does not request an email address or offer email recovery. A forgotten password cannot be recovered through email. Players can change a password while signed in with their current password.
- Every profile participates in rankings, including historical opt-outs and administrator profiles. Legacy consent values are retained as historical data and do not control ranking. Daily login rewards count in weekly and monthly XP.
- Public artwork uses content-addressed URLs, responsive background variants, HTTP caching and a bounded service-worker cache. Account data and remote avatar URLs are excluded from the shared worker cache. Account-scoped summary snapshots remain short-lived and are cleared on sign-out.
- Answer checks and the landing hero use a five-dot wave with reduced-motion support. The save-and-exit dialog no longer shows the game, level or question count.

## Verification

- TypeScript and ESLint passed with zero lint warnings. Next.js uses the current proxy convention.
- 262 unit tests passed in 50 files on the clean serial rerun. A concurrent run timed out under browser load, so its results were discarded.
- The production build and compiled CSS check passed.
- 105 browser tests passed against the production test build, including Chromium, Firefox, WebKit, responsive layouts, keyboard navigation, axe checks, reduced motion and offline image persistence. Axe scanned 11 routes at 390, 768 and 1440 pixels. Fixture tests block service workers to preserve request interception. The dedicated cache test enables them.
- The responsive route matrix also passed at 320 CSS pixels, covering narrow reflow. A focused offline test passed for Next.js optimized artwork. These checks do not replace manual browser zoom or screen-reader testing.
- Disposable PostgreSQL migration replay, role isolation, leaderboard inclusion and concurrent scoring checks passed. All 18 pgTAP assertions passed.
- The production-mode local browser workload passed three scenarios with up to 10 simultaneous browser contexts. The database audit found zero duplicate rewards and zero XP mismatches.
- The five-minute local k6 workload reached 10 virtual users and completed 506 iterations and 6,600 HTTP requests with zero HTTP failures. Overall p95 was 77.69 ms and p99 was 579.78 ms. The post-run database audit found zero duplicate rewards and zero XP mismatches. These are local results and do not establish hosted capacity.
- The full npm dependency audit reported zero vulnerabilities at the time of testing.
- Local content validation passed with 12,890 approved items, 116 pending items and zero unresolved duplicate-review flags. A small manual comparison of sample answers against the bundled public-domain WEBP passages found the sampled answers supported. This does not establish independent accuracy for every question.
- Hosted read-only checks returned HTTP 200 for Supabase Auth health and a zero-row PostgREST request. The live Vercel alias returned 200 for the landing and login pages and 307 for an unauthenticated dashboard. Existing edge headers included HSTS, nosniff and frame denial. The current live deployment did not return the new CSP or serve the new image worker.
- Read-only Chrome checks of the current live landing, login, registration and dashboard redirect passed at 390, 768 and 1440 pixels with no observed horizontal overflow or broken images. Live landing axe scans reported color contrast, ARIA attribute and accessible-name findings. The proposed local build passed the expanded scans after a sidebar wordmark correction. Verify the live results again after deployment.
- Vercel runtime error/fatal logs were checked for the available 30-minute window and returned no groups. The account's log retention limits longer checks.

## Deployment gates

The three corrected Level 2 prompts use the bundled WEB text. All 114 matching pairs now have pair-specific references and explanations. The source and published snapshots agree. Thematic associations still involve editorial judgment.

1. Merge the reviewed pull request only after separate approval. Verify the production Vercel deployment is READY and the alias points to the merged commit.
2. Verify CSP, the image worker, health endpoint and authenticated navigation on the deployed application. Run the uptime workflow and confirm alert recipients.
3. Verify hosted username sign-in, sign-out, game completion, daily claim and duplicate rejection, rankings and password change with explicitly authorized test accounts. Local SQL tests and catalog checks do not establish hosted Auth behavior.
4. Complete manual screen-reader, browser zoom and physical-device checks. Have an independent reviewer sign off on any question batches requiring editorial review.

The `production-uptime.yml` workflow checks the health endpoint every 15 minutes once on the default branch. The endpoint performs bounded Auth and zero-row database checks with short-lived coalescing. Its hosted execution remains to be verified.

## References

The [deployment runbook](./DEPLOYMENT-RUNBOOK.md) records migration order, preflight results and recovery precautions.

- [Image performance](https://web.dev/learn/images/performance-issues?hl=en)
- [Fetch priority](https://web.dev/articles/fetch-priority)
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)
- [Database audit](./DATABASE-AUDIT.md)
