# Game backend and database rollout

## Contracts

The browser starts quiz and matching rounds through their preload endpoints. Only public question text, choices and opaque matching IDs are returned. Submit answers to the corresponding PATCH endpoint. Completion uses `{sessionId, complete: true}`. The server verifies the authenticated owner, and the database serializes updates to each round. Retries return the stored result. A completed daily round cannot be restarted within the same UTC day.

The service role must be configured on the server as `SUPABASE_SERVICE_ROLE_KEY`, alongside `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never put the service role in a public variable. Player accounts use usernames and passwords. Supabase Auth stores a synthetic internal email for new accounts, and existing accounts resolve their Auth identifier by user ID. Password changes and account deletion verify the current password.

## Migration safety

The checked-in migration chain fixes errors in the original local scripts, including the duplicate 004 prefix, invalid trigger placement and ordering of the admin check. These edits do not change a database that already applied the old scripts. Compare the remote migration history and actual schema against the local files before deciding which migrations to apply. The previously observed remote history contained only `001_initial_schema`, under a timestamped version. Do not blindly run a migration repair command or replay the initial schema against an existing database.

1. Back up the target database and record its migration history, grants, policies, functions, triggers and table columns. Check the actual definitions of both `award_user_xp` overloads and existing account/profile triggers.
2. Restore a copy into a disposable database. Reconcile the historical versions with the local migration names. Apply only missing schema changes after reviewing their SQL against the copy. If older 004/005 versions were already applied, preserve their history and prepare a forward migration for any differences.
3. Apply the new verified round migration after the prerequisite schema exists. It restricts question and score access, revokes legacy scoring functions and installs the service-only game action function. Existing unfinished rounds made before this migration cannot be resumed through the new API.
4. Export the reviewed question bank with `npm run --silent export-question-seed > /tmp/question-bank.sql`. The exporter validates structure and unique IDs, emits SQL for approved records only and never connects to a database. Review the SQL and Scripture references, then apply it to the disposable database. Existing IDs are preserved with ON CONFLICT DO NOTHING. The repository seed includes achievements.
5. Run `supabase/tests/game_action.sql` as the database owner on the disposable database. It creates fixtures inside a transaction and rolls back. Also verify actual Supabase Auth registration, existing account login, RLS and API grants using separate player sessions.
6. Deploy compatible application code and schema in a coordinated maintenance window. Verify a small real player journey, XP and history, error rates and usage before wider access.

## Recovery

Keep a tested database backup and the previous application deployment available. If the new code fails, stop game writes and assess the migration and data compatibility before restoring the old application. Never reopen the old public XP functions or answer-key access as a quick fix. Recover from backup or prepare a reviewed forward fix; restoring a backup may discard subsequent writes. Record the chosen recovery point and reconcile any affected player progress.
