# Launch deployment runbook

## Current state

The production alias points to the READY deployment of `809816e` from `main`. The launch changes remain on the local feature branch. The Supabase project has no development branches, and branch creation was declined. The last hosted migration is `20270101133622_daily_login_rewards`. The five launch migrations below are absent from hosted history.

A read-only hosted preflight confirmed that the new timestamp column and index are absent, both ranking RPC signatures exist, and the two existing daily claims have valid dates and nonnegative XP. This is a point-in-time check. Repeat it immediately before applying the migrations.

## Release sequence

1. Obtain approval for the feature-branch push. Publish the reviewed changes and inspect the Vercel preview build for the exact commit. Use a staging database for authenticated checks. A preview connected to production does not establish staging isolation.
2. Obtain approval for a staging environment and its cost, or explicit approval of a production-only migration procedure. Take or verify a recoverable database backup before production DDL. Review the SQL and any existing legacy clients that still write session or XP tables.
3. Apply the following files in order to the approved database.
   - `20270101150000_harden_security_definers.sql` revokes direct client writes to scoring tables and restricts legacy function execution.
   - `20270101150100_include_daily_login_leaderboard.sql` adds and backfills claim timestamps from UTC dates and updates rankings. Historical claim times have day precision.
   - `20270101150200_unify_leaderboard_participation.sql` aligns the legacy ranking RPC with universal participation.
   - `20270101150300_clarify_launch_quiz_prompts.sql` corrects three ambiguous Level 2 prompts and updates their published snapshots. Existing round payloads are retained. The migration stops if the legacy source text has changed.
   - `20270101150400_review_matching_feedback.sql` replaces inherited group feedback with reviewed pair-specific references for all 114 published pairs. It updates source pairs and snapshots, clarifies two pair labels and preserves existing round payloads. It stops on unexpected source or snapshot content.
4. Check the hosted migration history and schema after each step. If the migration tool assigns its own version, reconcile the corresponding local migration version with the recorded version before using CLI migration commands. Earlier local numbered files and hosted migration versions already differ. Do not run an unrestricted `supabase db push` without first reviewing the proposed migration list.
5. Verify anonymous, player, cross-player and administrator permissions, a new daily claim, duplicate-claim rejection, all-time and period rankings, game completion and username/password sign-in. Use dedicated test accounts in staging. On production, use only explicitly authorized test accounts and writes.
6. Obtain separate approvals to create the pull request and merge it. Verify the production alias points to the merged commit and the deployment is READY. Check CSP, the image worker, authenticated navigation and `/api/health`. Confirm the uptime workflow runs and notifications reach the intended maintainers.
7. Complete screen-reader, browser zoom and physical-device checks. Record results in the launch audit before declaring launch ready.

## Local rehearsal

An isolated rehearsal passed with a temporary read-only export of the hosted matching and Level 2 quiz records. To repeat it, prepare an authorized JSON snapshot with `questions`, `levels` and `items` arrays in the shapes returned by `to_jsonb` on their respective tables. Include all matching levels and the complete Level 2 quiz. Keep the snapshot outside the repository and delete it after the run.

```sh
PG_BIN=/path/to/postgresql/bin bash scripts/qa/rehearse-launch-migrations.sh /private/path/snapshot.json
```

This uses a disposable local cluster and synthetic account records. It does not replace hosted staging tests.

## Recovery

Stop the release if any migration or role check fails. Inspect the recorded migration history and current schema before retrying. A Vercel rollback does not undo database changes. Restore from a verified backup or use a reviewed forward migration with explicit approval. Security grant changes and universal ranking visibility can affect existing clients immediately.
