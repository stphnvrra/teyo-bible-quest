# Feature coverage

Coverage describes the available automated evidence. A partial row still needs the listed checks on a hosted staging environment or with a human tester. Results are recorded in the release report.

| Area | Evidence | Coverage and limits |
| --- | --- | --- |
| Landing and navigation | `e2e/landing-responsive.spec.ts`, `launch-responsive.spec.ts`, axe | Browser navigation, mobile menus and responsive layout. Manual assistive technology review remains. |
| Registration and login | Auth unit tests, `auth-backgrounds.spec.ts`, isolated browser logins | Synthetic sign-in is exercised. New accounts use synthetic email addresses with automatic confirmation. Email verification and recovery are unavailable. |
| Logout and account isolation | Auth and security unit tests, `security_roles.sql`, browser identities | Session and role checks locally. Hosted identity provider behavior needs staging verification. |
| Dashboard and resume | `quest.spec.ts`, `fixed-levels.spec.ts`, `quest_overview` SQL, browser navigation | Saved state and level indicators tested locally. |
| Bible Trivia | Quiz API and component tests, SQL fixed-level tests, browser load, k6 | Correct answers, scoring, resume, completion and level progression. |
| Match Pairs | Matching API and component tests, SQL hearts tests, browser load, k6 | Matching, hearts, retries, completion and XP. |
| Daily Challenge | SQL tests, `daily-login-rewards.spec.ts`, mixed browser workload | Daily gameplay and reward claims locally. Hosted UTC boundary behavior remains a staging check. |
| Practice Mistakes | SQL and game tests, mixed browser workload | Uses a seeded incorrect answer; empty-bank behavior covered by application tests where present. |
| Fixed levels and question assignments | `fixed_quest_levels.sql`, `fixed_levels_high.sql`, pgTAP and hosted read-only validation | Structural integrity checked. Full semantic review of the question bank remains separate. |
| XP, achievements and unlocks | SQL integration, Vitest, browser load and k6 integrity checks | Reward deduplication, score and progression checked locally. |
| History and review | History unit tests, `history-responsive.spec.ts`, browser navigation | Pagination merge and responsive views tested. Concurrent inserts can shift offset-based pages. |
| Leaderboard | Local API load checks, responsive and axe tests, daily-login SQL regression | Period totals include daily login rewards and current-player responses are checked locally. |
| Profile and settings | Profile API unit tests, browser navigation and axe | Validation covered. Hosted avatar storage and account switching need staging verification. |
| Responsive UI | `launch-responsive.spec.ts` and synthetic screenshots | Six Chromium viewport sizes and Firefox/WebKit smoke routes. |
| Accessibility | `launch-accessibility.spec.ts` | Automated axe WCAG A/AA scans and keyboard checks. Screen-reader and zoom review remain manual. |
| Loading, toast and motion | `loading-navigation-ui.spec.ts`, `disclosure-motion.spec.ts`, component tests | Local interaction and reduced-motion coverage. |
| Authorization and privacy | PostgreSQL role tests, pgTAP, same-origin tests | Local anonymous, player and admin checks. Hosted provider and edge configuration need separate verification. |
| Offline and cache | Cache and tab-event unit tests | Storage handling covered at module level. Real device eviction and interrupted networks remain manual staging checks. |
| Admin question creation | API origin validation and database policies | Privileged boundaries reviewed; full hosted admin workflow remains unverified. |
| Performance | `scripts/qa/gameplay.k6.js` | Local production build, 10 VUs, business checks and latency thresholds. See concurrency report. |
| Password recovery | Source inventory and auth review | Blocked. No verified email is collected and no reset flow exists. A recovery design is required. |

## Route and interaction matrix

| Route | Feature | Test type | Result | Evidence | Issue |
| --- | --- | --- | --- | --- | --- |
| `/` | Landing navigation, demo, responsive layout | Playwright, axe | Pass locally | `landing-responsive.spec.ts`, `launch-accessibility.spec.ts` | Manual screen-reader review pending |
| `/login` | Sign in and redirect | Playwright, unit | Partial | `quest.spec.ts`, auth tests | Hosted provider not exercised |
| `/register` | Onboarding, validation | Playwright | Partial | `quest.spec.ts` | Real email verification unavailable |
| Recovery / auth callback | Password reset and email verification | Source review | Blocked | Registration uses synthetic addresses | No verified recovery channel |
| `/dashboard` | Resume, progress, daily reward modal | Playwright, SQL | Pass locally | `daily-reward-modal.spec.ts`, browser load | Hosted identity not exercised |
| `/quiz` | Trivia, answers, results and review | Playwright, SQL, Vitest | Pass locally | Browser load, `play.test.tsx`, fixed-level SQL | Manual device review pending |
| `/matching` | Pair selection, hearts and completion | Playwright, SQL, Vitest | Pass locally | Browser load, `matching_hearts.sql` | Manual device review pending |
| `/daily` | Daily challenge and login rewards | Playwright, SQL | Pass locally | `daily-login-rewards.spec.ts`, daily SQL | Hosted UTC boundary untested |
| `/quiz?mode=practice_mistakes` | Retry missed questions | Browser load, SQL | Pass locally | Mixed browser workload | Empty-bank and hosted content require staging review |
| `/levels` | Level access and progression | Playwright, SQL | Partial | Fixed-level tests and progression RPC | Full manual interaction review pending |
| `/history` | Filters, review and pagination | Playwright, Vitest | Pass locally | `history-responsive.spec.ts`, `history-window.test.ts` | Offset pages can shift on concurrent writes |
| `/leaderboard` | Periods and current player | Playwright, k6 | Pass locally | Responsive and k6 checks | Hosted ranking performance untested |
| `/achievements` | Earned badges | Playwright, axe, SQL | Partial | Accessibility and database tests | Hosted award history unverified |
| `/settings` | Profile and preferences | Playwright, Vitest | Partial | Profile API and responsive tests | Hosted avatar and account recovery unverified |
| Unknown route | Not-found handling | Browser / source | Partial | Next.js routing | Full visual review pending |
