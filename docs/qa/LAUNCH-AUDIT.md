# Launch audit

## Decision

**Locally validated. Hosted launch approval remains open.** The production deployment and database have not been changed. Supabase declined the requested staging-branch creation, and no existing staging branch was available. Hosted sign-in with a test player and staging role isolation remain unverified.

## January 2 verification

- The production alias still resolves to READY commit `809816e`. Hosted migration history ends at `20270101133622`. The five pending migrations have not been applied.
- Live landing, login and registration returned 200 and the dashboard redirected to login. The new health endpoint and image worker returned 404. HSTS, nosniff and frame denial were present. The new CSP remains undeployed.
- Read-only hosted fingerprints matched a restored local snapshot of 47 source questions, 20 level records and 117 published items. The snapshot is scoped to affected content and is not a full database backup.
- A fresh snapshot covering the complete affected quiz level and all matching levels contained 54 questions and 124 published items. All five migrations passed the disposable PostgreSQL rehearsal, including existing-round preservation and new matching feedback. The full local role, leaderboard and scoring suite and 18 pgTAP assertions passed.
- The pending security migration now also pins the shared timestamp trigger search path. The hosted advisor reported six mutable search paths and executable security-definer warnings. The migration restricts legacy functions and preserves the intentionally authenticated ranking and administrator APIs.
- Supabase reports leaked-password protection disabled. Its hosted feature requires Pro or above. No plan or billing changes were made. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)
- The latest navigation changes passed seven responsive browser checks, 262 unit tests, lint, type checking, the production build and the compiled CSS check. Manual screen-reader and physical-device checks remain open.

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

Read-only review of the first two hosted quiz levels identified three ambiguous Level 2 prompts. A local migration clarifies Jude 24–25, Philemon 10–16 and Philippians 4:6–7 using the bundled WEB text. A PostgreSQL regression test verifies the corrected snapshots and unchanged existing round payloads. The corrections are not yet hosted.

All 114 hosted matching pairs inherited their source group's explanation and reference. The local matching review assigns pair-specific explanations and references using the bundled WEB index, and clarifies two labels. The generated migration preserves existing round payloads. A disposable database test verifies synchronization for all 114 pairs. Reference existence is checked by the generator. These thematic associations still involve editorial judgment.

The five pending migrations also passed a disposable PostgreSQL rehearsal against a read-only snapshot of the actual hosted matching and Level 2 quiz records. The rehearsal covered 54 source records, 124 published items and their grouping, verified level integrity and scored a new match. The temporary snapshot was removed. This does not verify hosted Auth, permissions or the full production schema.

1. Obtain authorization for a staging environment or explicitly approve an alternative deployment procedure. Supabase staging creation was declined. No production database writes were made.
2. Review the five pending migrations in order, reconcile the hosted migration history and test anonymous, player and administrator isolation in staging. They harden legacy functions and grants, include daily rewards in rankings, align the legacy leaderboard RPC with universal participation, and clarify quiz and matching feedback.
3. Verify real hosted username sign-in, sign-out, game completion, daily claims, and password change with dedicated test accounts. Email delivery is not part of this product.
4. Verify the preview's CSP, browser console, image cache, and authenticated routes. The new CSP allows inline scripts and styles for Next.js and permits HTTPS images. Tighten it further with nonces if the application adopts a compatible rendering strategy.
5. Complete manual screen-reader, browser zoom and real-device checks. Automated axe, keyboard and viewport checks cover a subset of this work. Have an independent reviewer check any question batches requiring editorial sign-off.
6. Push, create a pull request and merge only after the separate approvals required by AGENTS.md. Verify the production deployment commit and alias. Run the health workflow and confirm alert recipients after deployment.

The `production-uptime.yml` workflow checks the new health endpoint every 15 minutes after it reaches the default branch. The endpoint performs bounded Auth and zero-row database checks with short-lived coalescing. The workflow has not run against production yet. Hosted Supabase still reports leaked-password protection disabled. Review availability and cost of that provider setting before enabling it. Existing password validation accepts eight or more characters.

## References

The [deployment runbook](./DEPLOYMENT-RUNBOOK.md) records migration order, preflight results and recovery precautions.

- [Image performance](https://web.dev/learn/images/performance-issues?hl=en)
- [Fetch priority](https://web.dev/articles/fetch-priority)
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)
- [Database audit](./DATABASE-AUDIT.md)
