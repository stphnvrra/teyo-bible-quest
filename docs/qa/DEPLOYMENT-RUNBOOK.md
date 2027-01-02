# Launch deployment runbook

## Current state

The five launch migrations were applied to the hosted project on January 2 after explicit production-only approval and a scoped local rehearsal. Supabase assigned the versions shown below. The local filenames now match those versions. PR #20 was merged at `042a8a1` and the production alias was verified against a READY deployment. CI and the authorized hosted smoke test passed on January 2. See the [launch audit](./LAUNCH-AUDIT.md) for remaining manual checks.

The preflight found three valid daily claims and matching content identical to the scoped snapshot. The snapshot is not a full production backup. Hosted postflight verified claim timestamps, ranking and scoring grants, published level validation and matching feedback.

## Applied migrations

- `20270102043245_harden_security_definers.sql` restricts legacy scoring writes and function execution.
- `20270102043316_include_daily_login_leaderboard.sql` adds claim timestamps and includes daily rewards in rankings. Historical timestamps have day precision.
- `20270102043322_unify_leaderboard_participation.sql` aligns the legacy ranking RPC with universal participation.
- `20270102043327_clarify_launch_quiz_prompts.sql` corrects three Level 2 prompts and their published snapshots.
- `20270102043332_review_matching_feedback.sql` updates all 114 published pairs with reviewed references and explanations. Existing round payloads are retained.

## Pending follow-up

`20270102054608_refine_launch_matching_references.sql` is a proposed forward migration for three matching references. It has passed a disposable scoped-snapshot rehearsal and has not been applied to production. Obtain explicit production approval and a fresh scoped snapshot before applying it. Verify source and published references afterward and retain existing round payloads.

## Release verification

1. Verify the PR head and successful CI. Obtain separate approval before merging.
2. Check that the production deployment is READY and its alias resolves to the merged commit. Verify CSP, the image worker, health endpoint and authenticated navigation.
3. Use explicitly authorized test accounts to check hosted username sign-in, sign-out, game completion, daily claims, duplicate rejection and rankings. Confirm the uptime workflow and alert recipients.
4. Complete manual screen-reader and physical-device checks. Verify zoom on the affected routes when layouts change.

Earlier numbered local migrations and some historical hosted versions differ. Review the entire migration list before using the CLI. Do not run an unrestricted `supabase db push` against this project.

## Local rehearsal

An isolated rehearsal passed with a temporary read-only export of the hosted matching and Level 2 quiz records. To repeat it, prepare an authorized JSON snapshot with `questions`, `levels` and `items` arrays in the shapes returned by `to_jsonb` on their respective tables. Include all matching levels and the complete Level 2 quiz. Keep the snapshot outside the repository and delete it after the run.

```sh
PG_BIN=/path/to/postgresql/bin bash scripts/qa/rehearse-launch-migrations.sh /private/path/snapshot.json
```

This uses a disposable local cluster and synthetic account records. It does not replace hosted staging tests.

## Recovery

Stop the release if any migration or role check fails. Inspect the recorded migration history and current schema before retrying. A Vercel rollback does not undo database changes. Restore from a verified backup or use a reviewed forward migration with explicit approval. Security grant changes and universal ranking visibility can affect existing clients immediately.
