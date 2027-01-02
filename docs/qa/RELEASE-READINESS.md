# Release readiness

This is the historical audit. See [the current launch audit](./LAUNCH-AUDIT.md) for updated decisions, results and deployment gates.

## Decision

**NOT READY FOR LAUNCH** under the supplied acceptance checklist.

The local game, authorization, database and concurrency checks passed. Password recovery and email verification cannot be exercised because new accounts use synthetic email addresses and no verified recovery channel or reset route exists. A product decision and secure identity design are needed. The local database hardening migration has not been applied to the hosted project. Hosted staging verification, manual assistive-technology review and deployed security-header checks also remain outstanding.

## Scope and revision

The audit used branch `feature/biblical-visual-redesign`, base commit `3999127e2ba95872344e15766fd66bc79a18a775`, and uncommitted local changes. The final working-tree fingerprint is recorded in [worktree-fingerprint.json](./evidence/worktree-fingerprint.json). Independent review led to additional leaderboard, validation and authentication changes, followed by the regression and load reruns reported below.

Tests ran on Node 24, Next.js 16.5.1, PostgreSQL 16.14 and Chromium, Firefox and WebKit. The local Supabase-compatible adapter uses synthetic authentication and real migrated SQL. Hosted database catalog and fixed-level validation were read-only. No production writes or deployments were performed.

## Test results

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| ESLint | Passed with 29 warnings and zero errors |
| Vitest | 43 files, 234 tests passed |
| PostgreSQL integration | Passed, including 18 pgTAP assertions and concurrent SQL submissions |
| Production build and CSS | Passed |
| Dependency audit | Zero reported vulnerabilities after compatible lockfile updates |
| Browser regression | 56 passed, zero failed or skipped |
| Accessibility | Automated axe and keyboard checks passed in the browser suite. Manual screen-reader review remains |
| Ten-browser workloads | Three scenarios passed with 10 independent contexts each |
| k6 | Ten VUs for five minutes, 6,860 requests, zero HTTP failures, 15,796 successful checks |
| Local data integrity | Zero duplicate rewards and zero XP mismatches in the load audit |

The final automated suites reported zero failures and zero skipped browser tests. Hosted authentication and recovery, deployed edge behavior, real-device testing and manual assistive-technology checks remain blocked or untested as described below. The [bug report](./BUG-REPORT.md) lists the confirmed fixes and their severity.

The initial full Vitest run had 11 failures caused by stale request and status test fixtures. They were corrected. A later run alongside browser tests timed out in one toast test. The clean serial rerun passed all 234 tests. The first full browser run had one responsive accessible-name locator failure, corrected and retested. The final full browser rerun passed all 56 tests. See [Playwright evidence](./evidence/playwright-summary.txt).

## Concurrency and database

Overall API p95 was 32.79 ms and p99 was 71.76 ms. Start p95 was 32.76 ms. All configured thresholds passed on the local host. See [concurrency report](./CONCURRENCY-REPORT.md) for endpoint metrics, the browser workload and integrity results.

The hosted structural audit validated 2,954 quiz levels and 19 matching levels with no invalid published levels or duplicate assignments. This does not establish semantic accuracy for every question. See [database audit](./DATABASE-AUDIT.md) for scope and role checks.

## Remaining gates

- Decide how players securely recover accounts. Username-only registration cannot support email recovery without a verified contact or another secure recovery mechanism.
- Review and apply the local security and leaderboard migrations through the authorized deployment process. Recheck role isolation in staging.
- Review the existing automatic leaderboard participation policy and historical opt-out handling before launch.
- Verify hosted Auth, real email delivery if adopted, Vercel edge behavior, security headers and operational monitoring in an approved staging environment.
- Complete manual screen-reader, zoom and real-device testing. Review question accuracy independently where required.
- Review the remaining lint warnings and the Next.js middleware deprecation before a future framework upgrade.

No push, pull request, migration application or deployment is included in this audit.

## Property checks

The `verify/` ledger records seven sampled properties for history pagination and origin checks. `100x verify status` checks the recorded source hashes and evidence. `100x verify run` reruns the checks. A seed-1 mutation sample caught one of two history edits and both origin edits. The surviving history edit changed a type tag in a comparison where the opposite tag was already known, producing the same comparison result. These samples do not prove the complete application correct.
