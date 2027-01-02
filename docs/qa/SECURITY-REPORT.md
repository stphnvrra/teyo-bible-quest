# Security review

Scope is source review, read-only hosted catalog inspection and isolated local SQL testing. No intrusive tests were run against production. The five approved launch migrations were subsequently applied to production. This is a targeted review, not a penetration-test certification.

Authentication throttling accepts the Vercel-overwritten `x-forwarded-for` header only when running on Vercel. Other hosts share a fallback bucket, which can throttle unrelated users. Configure a trusted proxy integration before deploying elsewhere. Verify the deployed edge behavior in staging. [Vercel request headers](https://vercel.com/docs/headers/request-headers) describe the platform guarantee.

The existing leaderboard migration enables automatic participation and overwrites historical opt-outs. The audit preserves that behavior. Review the privacy policy and consent requirements before launch.

| OWASP WSTG v4.2 area | Evidence and outcome |
| --- | --- |
| Information gathering | Enumerated application tables, functions, policies and triggers in the hosted catalog. No Storage buckets were present. |
| Authentication | Reviewed login rate limiting, generic invalid-credential responses and server-side Supabase user verification in `src/app/api/auth/login/route.ts` and `src/lib/supabase/server.ts`. Live email/reset flows require separate configured test accounts. |
| Authorization | `supabase/tests/security_roles.sql` tests anonymous and authenticated isolation, actual affected rows, admin reads, privileged writes and RPC grants. Local tests passed. |
| Legacy scoring writes | Hosted grants already deny direct client writes to sessions and answers. The local hardening migration removes obsolete write policies and explicitly revokes client writes to session, answer and XP ledger tables. Local role tests attempt direct inserts and updates. |
| Session management | Cookie handling and protected route middleware reviewed in `src/middleware.ts` and `src/lib/supabase/server.ts`. Browser session tests are maintained separately. Same-origin checks now reject cross-site logout, login, registration, profile changes and admin question creation. Three focused unit tests passed. |
| Input validation | Profile avatar SQL constraints reject SVG and oversized values in local role tests. The profile API validates and reprocesses image bytes before storage. Full upload browser testing is tracked separately. |
| Database injection / privilege escalation | A local direct-SQL fixture reproduced an unpinned `is_admin()` resolving a caller's temporary profile table. The new local migration qualifies relations, pins search paths, removes direct trigger-function execution and revokes legacy XP-ledger writes. The regression fails without it and passes with it. |
| Configuration | Verified hosted RLS is enabled on all 20 public tables. The authenticated role cannot update `profiles.is_admin` or execute protected gameplay RPCs. Service-role credentials remain server-side in the reviewed client module. |
| Browser security / headers / dependencies | Origin rejection and safe return paths have focused tests. No application-wide CSP or other browser security headers were configured in `next.config.ts` during review. Cross-origin mutation guards have focused tests. A full automated XSS scan and deployed header review remain outstanding. The npm advisory audit initially found two moderate transitive advisories. Compatible lockfile updates resolved them and the subsequent audit reported zero vulnerabilities. |

The search-path reproduction required direct SQL access and the ability to create temporary tables. No route providing arbitrary SQL was identified, and the finding is defense in depth. The approved `20270102043245_harden_security_definers.sql` migration was applied to production on January 2. Catalog checks confirmed the expected grant restrictions.

Run the isolated checks with `npm run test:fixed-level-db`. See [DATABASE-AUDIT.md](./DATABASE-AUDIT.md) for prerequisites. The test includes a malicious temporary relation, invalid avatar input, attempted privilege escalation and cross-account update checks.

Reference [OWASP WSTG v4.2](https://wstg.owasp.org/v4.2/) and [Supabase RLS testing](https://supabase.com/docs/guides/database/postgres/testing-row-level-security).

## WSTG v4.2 checklist

| Test | Status | Evidence |
| --- | --- | --- |
| WSTG-IDNT-04, account enumeration | Partial | Generic login failure and rate limiting reviewed. Username availability is intentionally public during registration. Hosted timing behavior remains untested. |
| WSTG-ATHN-03, weak lockout | Partial | Local auth rate-limit RPC and request paths reviewed. Hosted proxy IP handling requires staging verification. |
| WSTG-ATHN-04, authentication bypass | Pass locally | Protected routes, API auth tests and role tests. |
| WSTG-ATHN-07, password policy | Partial | Registration and profile validation tests. |
| WSTG-ATHN-09, password reset | Blocked | New accounts use synthetic email addresses. No verified recovery channel or reset route exists. Product and identity design is required before testing email recovery. |
| WSTG-ATHZ-02, authorization bypass | Pass locally | Anonymous and authenticated SQL role tests and protected RPC grants. |
| WSTG-ATHZ-03, privilege escalation | Pass locally | Admin promotion and temporary-relation regression checks. |
| WSTG-ATHZ-04, object references | Pass locally | Cross-player reads, updates and game resume ownership checks. |
| WSTG-INPV-01 and 02, XSS | Partial | Source review and input validation tests. No exhaustive browser payload scan was performed. |
| WSTG-INPV-05, SQL injection | Partial | Parameterized SQL and bounded API input reviewed. No hosted active scan was performed. |
| WSTG-SESS-05, CSRF | Partial | Local origin rejection tests cover sensitive mutations. Deployed proxy behavior remains unverified. |
