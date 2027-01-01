# Fixed quest levels

Bible Trivia uses ten questions per published level. Match Pairs uses six relationships per board. Published content is stored as a snapshot so later edits to the source bank do not change a player's level. New content is assigned only by the assignment command.

## Database rollout

1. Review and apply `supabase/migrations/20270101111727_fixed_quest_levels.sql` to the intended database with the normal migration workflow.
2. Run `npm run levels:audit` and `npm run levels:assign -- --dry-run` against that database. These commands only read.
3. After authorization for that database, run `npm run levels:assign -- --apply --confirm-project PROJECT_REF`. The confirmation must match the configured Supabase host. Assignment runs transactionally and preserves published levels.
4. Run `npm run levels:validate` and `npm run levels:report`. Deploy the matching application version after the database is ready.

The commands use the server-side Supabase URL and service role key from the environment or Next.js environment files. Keep the key private. A dry run requires the migration to be installed. No production migration or assignment is performed by running the application.

The audit and assignment scan the full bank. A local PostgreSQL 16 benchmark at a comparable size took about 7 seconds for audit and 13 seconds for assignment. If the API gateway times out, run the corresponding function as an authorized database owner in the SQL editor or a database session. The read-only function is `SELECT public.audit_fixed_quest_levels();` and the explicitly authorized write is `SELECT public.assign_fixed_quest_levels();`. Check the report and validate after assignment. The assignment is transactional and safe to repeat.

## Source audit

The read-only production audit on 2027-01-01 found 31,436 trivia rows, all approved, with 29,548 distinct normalized question texts and 1,888 duplicate rows. The raw difficulty distribution was 11,031 easy, 10,638 medium and 9,767 hard. No explanations, references or answer keys were missing. Fifteen rows used the non-Scripture placeholders “Canonical”, “Tradition” or “Psalm titles”. Excluding them leaves 29,545 distinct eligible questions, or 2,954 proposed levels and five reserve questions.

The matching bank contained 10,004 approved rows and 30,032 relationship entries. There were 116 distinct normalized relationships. A read-only simulation of the assignment order produced 19 compatible six-pair boards and two reserve relationships. Most source rows contained three relationships. These counts describe the audit, and may change as the bank changes.

The local WEBP reference parser could not resolve 179 trivia rows and 18 matching entries. Most use book names, chapter ranges or comma-separated verses that the parser does not support. The three placeholder values are excluded. The remaining unsupported formats require editorial review before their validity can be asserted. The initial audit preceded publication. Production now contains 2,954 trivia levels and 19 matching levels, validated after assignment.

## Player data and rewards

Existing attempts retain their saved payload and remain resumable. Existing progression, XP and history are preserved. New attempts use the published snapshot for their mode and level. Trivia and matching unlock independently. Failed attempts can be retried, and an unfinished attempt can be resumed. Rewards are recorded in the existing per-player reward ledger so repeated answers and completion requests cannot award the same reward twice.

Content corrections require a controlled revision of the affected level and an explicit decision about existing attempts. Do not delete or regenerate published assignments during routine assignment.
