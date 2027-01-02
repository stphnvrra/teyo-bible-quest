# Launch audit

## Decision

**Production deployment and automated launch checks passed for PR #20.** The remaining human checks and alert-recipient confirmation are listed below. The approved production-only migration procedure used a scoped snapshot and a disposable rehearsal. No full production backup or staging branch was verified.

## January 2 production verification

- GitHub main commit `042a8a1` passed CI (run 53250154998). The production Vercel deployment was READY and the production alias resolved to that commit.
- Supabase recorded all five approved migrations at versions `20270102043245` through `20270102043332`. Local filenames match the recorded versions. Hosted postflight found zero null claim timestamps and zero matching source mismatches across 114 feedback records. Anonymous ranking execution and direct authenticated scoring writes were denied.
- Two authorized temporary players tested registration, daily claims and duplicate rejection, quiz and matching completion, incorrect-match heart loss, rankings, password change and sign-in. Cross-account access returned 404. Both test accounts were deleted and their profiles verified absent.
- The deployed health endpoint and image worker returned 200. Protected routes redirected unauthenticated visitors. CSP, HSTS and other security headers were present. The uptime workflow passed (run 53250550128).
- Live public landing, login and registration axe checks found no violations at 390, 768 and 1440 pixels. No broken images or horizontal overflow were observed. Chrome zoom checks at 200% and 400% passed on public routes. These checks do not replace human screen-reader or physical-device testing.
- The security advisor reports intentional executable definers for `is_admin`, guarded `admin_adjust_xp` and ranking RPCs. Eight RLS-enabled tables have no policies and remain server-owned. Leaked-password protection remains disabled; no billing changes were made.
- PR #21 corrected expected unauthenticated error logging. Main commit `7e99310` passed [CI](https://github.com/stphnvrra/teyo-bible-quest/actions/runs/53253194101) and was deployed to the READY production alias. Health and landing returned 200, unauthenticated user requests returned 401, and the available 30-minute error/fatal log query returned no entries.

## Product decisions

- Registration uses a username and password. The app does not request an email address or offer email recovery. A forgotten password cannot be recovered through email. Players can change a password while signed in with their current password.
- Every profile participates in rankings, including historical opt-outs and administrator profiles. Legacy consent values are retained as historical data and do not control ranking. Daily login rewards count in weekly and monthly XP.
- Public artwork uses content-addressed URLs, responsive background variants, HTTP caching and a bounded service-worker cache. Account data and remote avatar URLs are excluded from the shared worker cache. Account-scoped summary snapshots remain short-lived and are cleared on sign-out.
- Answer checks and the landing hero use a five-dot wave with reduced-motion support. The save-and-exit dialog no longer shows the game, level or question count.

## Verification

- The production uptime workflow was active and its manual run passed, but no scheduled runs appeared during the observed window. The follow-up staggers its 15-minute schedule to reduce scheduling contention. Verify a successful scheduled run after release and confirm alert recipients separately. [GitHub documents scheduling delays and dropped jobs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

- A follow-up cross-translation review checked the 114 matching references and identified three that needed clearer support. A local forward migration refines them and preserves existing rounds. The isolated PostgreSQL suite and a scoped snapshot rehearsal passed. This follow-up migration has not been applied to production. See the [question cross-check](./QUESTION-CROSSCHECK.md).

- The current local follow-up passed TypeScript, ESLint, all 264 unit tests, the production build, compiled CSS checks and 117 browser tests.
- Public and player screens were scanned for bundled image URLs, including CSS backgrounds. Their image responses were verified offline in the service-worker cache. CI now builds and runs this opt-in cache test separately. Account images and remote URLs remain excluded from the shared cache.
- Quiz and matching feedback now update an existing polite status region. A keyboard regression verifies the region remains connected across feedback updates. This does not establish how every screen reader announces it.
- TypeScript and ESLint passed with zero lint warnings. Next.js uses the current proxy convention.
- 262 unit tests passed in 50 files on the clean serial rerun. A concurrent run timed out under browser load, so its results were discarded.
- The production build and compiled CSS check passed.
- 114 browser tests passed against the production test build, including Chromium, Firefox, WebKit, responsive layouts, keyboard navigation, axe checks, reduced motion and offline image persistence. Axe scanned 11 routes at 390, 768 and 1440 pixels. Fixture tests block service workers to preserve request interception. The dedicated cache test enables them.
- The responsive route matrix also passed at 320 CSS pixels, covering narrow reflow. A focused offline test passed for Next.js optimized artwork. These checks do not replace manual browser zoom or screen-reader testing.
- Disposable PostgreSQL migration replay, role isolation, leaderboard inclusion and concurrent scoring checks passed. All 18 pgTAP assertions passed.
- The production-mode local browser workload passed three scenarios with up to 10 simultaneous browser contexts. The database audit found zero duplicate rewards and zero XP mismatches.
- The five-minute local k6 workload reached 10 virtual users and completed 506 iterations and 6,600 HTTP requests with zero HTTP failures. Overall p95 was 77.69 ms and p99 was 579.78 ms. The post-run database audit found zero duplicate rewards and zero XP mismatches. These are local results and do not establish hosted capacity.
- The full npm dependency audit reported zero vulnerabilities at the time of testing.
- Local content validation passed with 12,890 approved items, 116 pending items and zero unresolved duplicate-review flags. A small manual comparison of sample answers against the bundled public-domain WEBP passages found the sampled answers supported. This does not establish independent accuracy for every question.
- Hosted capacity is not established by local load tests. The production smoke test was deliberately limited to two temporary accounts.

## Remaining launch checks

1. Complete human screen-reader and real-device checks, including game play and navigation. Public-route zoom and automated accessibility checks are recorded above.
2. Obtain independent editorial sign-off for any question batches requiring it. The source validation and sample checks do not establish accuracy for every question.
3. Confirm who receives uptime alerts and that their notification settings are enabled. The scheduled workflow checks the health endpoint every 15 minutes, and a hosted run passed.
4. Release the follow-up accessibility and artwork checks through the approved Git workflow, and obtain separate approval for the reference migration before applying it to production.

The three corrected Level 2 prompts use the bundled WEB text. All 114 matching pairs have pair-specific references and explanations. The source and published snapshots agree. Thematic associations still involve editorial judgment.

## References

The [deployment runbook](./DEPLOYMENT-RUNBOOK.md) records migration order, preflight results and recovery precautions.

- [Image performance](https://web.dev/learn/images/performance-issues?hl=en)
- [Fetch priority](https://web.dev/articles/fetch-priority)
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)
- [W3C status messages](https://www.w3.org/WAI/WCAG21/Techniques/aria/ARIA22)
- [Database audit](./DATABASE-AUDIT.md)
