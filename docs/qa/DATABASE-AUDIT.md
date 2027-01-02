# Database audit

## Environment and scope

The Supabase project for Bible Quest was inspected using read-only catalog queries. It reported PostgreSQL 17.12, 20 public tables, RLS enabled on all 20, 39 public policies, 34 public functions and 5 non-internal app/auth triggers. The storage catalog had no buckets and pg_cron was not installed. External scheduling was not independently verified. No production rows were written or test accounts created.

The local migration replay uses a disposable PostgreSQL 16.14 cluster with minimal auth fixtures. It does not reproduce the full hosted Supabase Auth, PostgREST or Storage services. The new hardening and daily-login leaderboard migrations are local only and have not been applied to production. Local SQL tests cover rolling-period XP, repeat claims and existing all-time totals.

## Results

| Check | Evidence | Result |
| --- | --- | --- |
| Published level integrity | Read-only `select public.validate_fixed_quest_levels()` on the hosted project | Valid. 2,954 quiz levels and 19 matching levels; zero invalid published levels or duplicate published content. Five quiz and two matching items remain in reserve. |
| Migration replay and constraints | `npm run test:fixed-level-db` with PostgreSQL and pgTAP configured as below | Passed, including fixed assignments, high levels, matching hearts, daily rewards and RLS checks. |
| Atomic start and answer | Independent PostgreSQL connections in `scripts/test-fixed-quest-levels.sh` | Passed: one session, one saved answer and 10 combined XP. |
| Role isolation | `supabase/tests/security_roles.sql` | Passed for anonymous, two players and an administrator. Checks private rows, own and cross-account updates, admin promotion, XP insertion, question keys, avatar bounds and protected RPC grants. |
| pgTAP | `supabase/tests/fixed_levels_pgtap.sql` and `security_roles_pgtap.sql` | 18/18 assertions passed, including locked levels, resume ownership, protected function grants and actual role-based row counts. |

The live level audit checks structural integrity. It does not establish independent semantic accuracy of every Bible question or validate all XP balances against historical records.

## Reproduce

Install PostgreSQL with its server binaries and pgTAP, then run:

```sh
PG_BIN=/path/to/postgresql/bin npm run test:fixed-level-db
```

The runner detects an installed pgTAP extension. Alternatively set `PGTAP_SQL` to the generated pgTAP SQL file. If neither is available, pgTAP is explicitly skipped by the runner. This audit used PostgreSQL 16.14 and pgTAP 1.3.3. The runner creates and removes its own temporary cluster and uses only a Unix socket.

To reproduce the recorded pgTAP run from an unpacked pgTAP 1.3.3 source tree, use the following commands with paths for your installation.

```sh
export PG_BIN=/path/to/postgresql/bin
export PGTAP_SOURCE=/path/to/pgtap-1.3.3
make -C "$PGTAP_SOURCE" PG_CONFIG="$PG_BIN/pg_config" sql/pgtap.sql
PGTAP_SQL="$PGTAP_SOURCE/sql/pgtap.sql" npm run test:fixed-level-db
```

The sanitized output is in [evidence/database-tests.txt](./evidence/database-tests.txt). The runner checks both TAP plans and their assertion counts.

## Sources

- [Supabase database testing](https://supabase.com/docs/guides/database/testing)
- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase RLS testing](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)
