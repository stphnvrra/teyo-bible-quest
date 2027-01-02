# Launch QA plan

## Scope and safety

The audit covers public and authenticated routes, game rules, saved progress, progression, rewards, account isolation, accessibility, responsive layouts and operational readiness. The local test stack creates a disposable PostgreSQL cluster and synthetic accounts. It binds HTTP to loopback and refuses other load targets. Hosted Supabase inspection was read-only. No production load, writes, migrations or deployment were authorized or performed.

The local HTTP adapter executes the application's migrated SQL under PostgreSQL roles. It provides synthetic authentication and a limited PostgREST-compatible surface. It does not reproduce hosted Auth, email delivery, Storage, network infrastructure or all PostgREST behavior.

## Run locally

Use Node 24, npm, PostgreSQL 16 server tools, pgTAP, k6 and Playwright browsers. The app build may need internet access to obtain its configured fonts.

~~~sh
npm ci
npx playwright install chromium firefox webkit
npm run typecheck
npm run lint
npm run test:unit
PG_BIN=/path/to/postgresql/bin npm run test:db
npm run build
npm run check:css
npm run test:e2e
npm run test:a11y
PG_BIN=/path/to/postgresql/bin npm run test:browser-load
PG_BIN=/path/to/postgresql/bin npm run test:load
# Or run the production build and both isolated workloads
PG_BIN=/path/to/postgresql/bin npm run test:qa
~~~

Set `PGTAP_SQL` to a generated pgTAP SQL file if the extension is not installed. Without either, the database runner reports the pgTAP checks as skipped. CI installs the extension. Install k6 separately for the load commands. The load duration defaults to five minutes. `QA_LOAD_DURATION=10s` is suitable only for a smoke test.

## Evidence

- [Feature coverage](./FEATURE-COVERAGE.md) and [system inventory](./SYSTEM-INVENTORY.md) map the test scope.
- [Database audit](./DATABASE-AUDIT.md) and [security review](./SECURITY-REPORT.md) describe role and catalog checks.
- [Concurrency report](./CONCURRENCY-REPORT.md) records actual browser and API results.
- [Bug report](./BUG-REPORT.md) records fixes and limitations.
- [Release decision](./RELEASE-READINESS.md) records the tested revision and remaining gates.
- Sanitized JSON summaries are in `docs/qa/evidence`. Synthetic viewport screenshots are in `docs/qa/screenshots`.

## CI

The regression workflow runs type checking, lint, Vitest, local PostgreSQL checks, a production build and Playwright including axe. Browser traces and screenshots are retained for seven days on failure. The isolated load workflow is manually dispatched and never targets a hosted deployment.

## Research

The implementation follows the relevant sections of [Playwright browser contexts](https://playwright.dev/docs/browser-contexts), [Playwright projects](https://playwright.dev/docs/test-projects), [axe integration](https://playwright.dev/docs/accessibility-testing), [Next.js testing](https://nextjs.org/docs/app/guides/testing), [Supabase database testing](https://supabase.com/docs/guides/database/testing), [k6 constant VUs](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/constant-vus/), [k6 thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [OWASP WSTG](https://wstg.owasp.org/v4.2/) and [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/).
