# Loading experience QA

## Scope and implementation

The loading system uses the existing cream, navy and gold palette. Full-page loading uses a gold ring and a short reflection. Content requests use layout-specific skeletons. Buttons retain their labels while pending. Reflection rotation is hydration-safe, stops on unmount and is hidden from screen readers. Reduced-motion mode disables rotation animations and shimmer.

Requests are bounded to 15 seconds. Failed mutations are not automatically retried. Existing cached rankings remain visible if a refresh fails. Protected pages offer session recovery if initial session discovery stalls. Static login and registration content remain available immediately. Error and not-found pages provide recovery links.

The [reference audit](devotional-reference-audit.md) records all 36 reflections checked against the public-domain World English Bible. No passage text is fetched at runtime.

## Route inventory

All responsive checks use 360×800, 390×844, 768×1024, 1024×768, 1366×768 and 1920×1080 where applicable. The shared visual baselines cover 390, 768 and 1366 pixels.

| Route or feature | Loading type | Theme | Responsive | Accessibility / recovery | Test result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Landing | Full-page / inline | Gold ring | Responsive navigation | Status; retry account check | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Login | Static form / submit | Gold ring | Responsive form | Labels, error and retry | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Register | Static steps / submit | Gold ring | Responsive steps | Labeled steps and errors | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Dashboard | Card skeleton | Gold placeholders | Responsive grid | Busy region; retry | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Bible Trivia | Question skeleton | Gold answers | Responsive game scene | Status; retry and resume | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Match Pairs | Two-column skeleton | Gold placeholders | Both lists visible | Status; retry and resume | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Daily Challenge / rewards | Inline / claim pending | Gold ring | Responsive rewards | Retry status or claim | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Practice Mistakes | Quiz skeleton | Gold answers | Shared game layout | Game recovery | Passed in gameplay suite | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Results / review | Inline save | Gold ring | Responsive cards | Retry and review | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| History | Row skeleton | Gold placeholders | Responsive rows | Status; retry | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Achievements | Collection skeleton | Gold placeholders | Responsive cards | Retry and empty states | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Leaderboard | Rank rows | Gold placeholders | Responsive rows | Retry; retain cached ranks | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Profile / Settings | Profile / form skeleton | Gold placeholders | Responsive controls | Labeled controls; retry | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Levels | Redirect | Destination theme | Dashboard layout | Destination recovery | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Errors / unknown routes | Recovery surface | Cream and gold | Responsive page | Retry or home link | Build and unit checks passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |
| Navigation / dialogs / tabs | In-place pending | Existing controls | Responsive controls | Keyboard and focus checks | Passed | [Browser suite](browser-results.txt), [screenshots](screenshots/) |

There are no standalone forgot-password, reset-password, auth-callback or verification pages in this checkout. Their behavior was not tested as separate routes.

## Evidence

- [Screenshots](screenshots/) include the full-page loader, dashboard, trivia, matching, leaderboard, profile, history, form and button states at three widths, plus the loaded dashboard.
- [Visual baselines](baselines/) cover full-page, matching and history states at three widths. These were captured on macOS Chromium with reduced motion and deterministic reflection selection. Cross-platform font rendering may require platform-specific baselines.
- [Local integration evidence](../qa/evidence/) contains sanitized database and browser results. The integration environment uses a disposable PostgreSQL instance and local authentication gateway, with no production writes.

## Commands and results

- `npm run typecheck` passed.
- `npm run lint -- .` passed with 29 existing warnings and no errors.
- `npm test -- --maxWorkers=2 --testTimeout=30000 --hookTimeout=30000` passed 257 tests in 48 files on the final source.
- `npm run build` passed after the session recovery change.
- `npm run check:css` passed.
- `npm run test:browser-load` passed three disposable database/browser scenarios with 30 synthetic accounts, a maximum of 10 simultaneous contexts, zero duplicate rewards and zero XP mismatches.
- `TEYO_E2E_PRODUCTION=1 TEYO_CAPTURE_LOADING_QA=1 npm run test:e2e -- --update-snapshots` generated the visual baselines. The initial run passed 76 of 79 tests. Three outdated or ambiguous selectors were corrected before the final regression run.
- `TEYO_E2E_PRODUCTION=1 npm run test:e2e` passed all 79 tests in 8.9 minutes, with zero failures or skips. See [browser results](browser-results.txt).
- The normal production build returned HTTP 404 for the test-only fixture route.
- `100x verify status` reported all recorded properties holding. The loading system handoff check also caught a deliberately broken request response.

The browser fixture is built with `TEYO_E2E=1` and the synthetic service at port 3211. Normal production builds return 404 for the visual fixture route. Browser testing includes Chromium, Firefox and WebKit where available.

## Bugs found and corrected

- Replaced a generic full-page loader used for component requests with appropriate placeholders.
- Prevented a stale level badge while a game session is loading.
- Prevented an empty notifications list from creating an accessibility landmark violation.
- Kept cached rankings visible after a refresh error.
- Added request deadlines and session initialization recovery.
- Updated older browser assertions that expected a white centered spinner for game and settings loading.

## Limitations

Automated axe checks do not establish full accessibility compliance. Screen-reader testing on physical devices and real slow networks remain manual checks. No live Supabase or Vercel data was modified. The working tree already contained unrelated changes, which were preserved.

## Changed files

The loading work is concentrated in the following files. The working tree also contains earlier changes for other features, which were preserved.

- Shared loading UI and styles — `src/components/ui/CenteredLoading.tsx`, `GameSpinner.tsx`, `Skeletons.tsx`, `RouteSkeleton.tsx`, `loading.module.css`.
- Reflections and request handling — `src/lib/devotional-messages.ts`, `src/lib/network-request.ts`.
- Session recovery — `src/components/providers/AuthProvider.tsx`, `ProtectedSessionGate.tsx`, `Providers.tsx`, `src/components/landing/player-context.tsx`.
- Game and account loading — `src/components/game/play-frame.tsx`, `src/components/feedback/ToastProvider.tsx`, `src/hooks/use-player-data.ts`, `src/hooks/use-quest-overview.ts`.
- Routes — `src/app/page.tsx`, route pages and loading fallbacks under `src/app/{achievements,daily,dashboard,history,leaderboard,login,matching,quiz,register,settings}`, and `src/app/{error,global-error,not-found}.tsx`.
- Tests and fixtures — `src/lib/{devotional-messages,network-request,loading-system}.test.ts`, `src/components/ui/{loading,RouteSkeleton}.test.tsx`, `src/components/providers/{AuthProvider,ProtectedSessionGate}.test.tsx`, `e2e/loading-experience.spec.ts`, `src/app/qa-loading/`, and updated browser assertions in `e2e/loading-navigation-ui.spec.ts`, `e2e/quest.spec.ts`, `e2e/landing-reward-polish.spec.ts`, `playwright.config.ts`.
- QA evidence — `docs/loading-qa/` and sampled verification records in `verify/`.

## Verification notes

The 100x verification ledger records sampled reflection and request properties. Request mutations were caught in all six sampled categories. Several reflection mutations survived because theme wording is not exhaustively asserted. One liveness score included timeouts, so it should not be interpreted as three assertion failures.

## QA counts and remaining issues

- Audited 16 route and feature groups. Added 36 referenced reflections, all 36 checked against the World English Bible.
- Added 23 loading browser cases and 13 tests in five new unit suites, including the cross-component handoff model. Existing tests were also updated.
- Final unit run passed 257, failed 0, skipped 0. Final browser run passed 79, failed 0, skipped 0. No required automated local checks were blocked.
- The browser suite includes nine screenshot comparisons, reduced-motion checks in Chromium, Firefox and WebKit, controlled request failures, keyboard and axe checks, and gameplay and authentication regression tests.
- Six loading and recovery issues were corrected during review. The initial browser run also exposed three stale or ambiguous test selectors, corrected before the successful final run.
- Thirty screenshots and nine baselines are stored in the folders above. The [unit output](unit-results.txt) and [final static checks](static-results.txt) accompany the browser output.
- Browser-load testing used the source immediately before the final session recovery adjustment. The final browser suite retested authentication and game flows against the adjusted build. Production data and physical assistive technology were not tested.
