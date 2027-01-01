-- Run against a migrated disposable database with pgTAP in the tap schema.
BEGIN;
SET LOCAL search_path = tap, public;
\ir quest_concurrency_fixture.sql
SELECT plan(10);
SELECT is((SELECT count(*)::integer FROM public.fixed_quest_items WHERE mode='quiz' AND level=1),10,'fixed quiz has ten items');
SELECT ok(NOT has_function_privilege('authenticated','public.quest_start(uuid,jsonb)','EXECUTE'),'clients cannot start rounds directly');
SELECT ok(NOT has_function_privilege('authenticated','public.quest_action(uuid,text,jsonb)','EXECUTE'),'clients cannot award answers directly');
SELECT ok(NOT has_table_privilege('authenticated','public.fixed_quest_items','SELECT'),'answer snapshots are private');
SELECT throws_ok($$SELECT public.quest_start('20000000-0000-4000-8000-000000000001','{"kind":"quiz","mode":"quiz","level":2}')$$,'P0001','LEVEL_LOCKED','locked level rejected');
CREATE TEMP TABLE tap_round AS SELECT public.quest_start('20000000-0000-4000-8000-000000000001','{"kind":"quiz","mode":"quiz","level":1}') AS result;
SELECT is((SELECT (result->>'level')::integer FROM tap_round),1,'requested level returned');
SELECT is((SELECT jsonb_array_length(result->'payload') FROM tap_round),10,'round contains ten questions');
SELECT is((SELECT public.quest_resume('20000000-0000-4000-8000-000000000001',(result->>'sessionId')::uuid)->>'level' FROM tap_round),'1','resume retains level');
SELECT throws_ok($$SELECT public.quest_resume('20000000-0000-4000-8000-000000000002',(SELECT (result->>'sessionId')::uuid FROM tap_round))$$,'P0001','ROUND_NOT_FOUND','another user cannot resume round');
SELECT is((SELECT public.quest_start('20000000-0000-4000-8000-000000000001','{"kind":"quiz","mode":"quiz","level":1}')->>'sessionId'),(SELECT result->>'sessionId' FROM tap_round),'repeated start resumes same round');
SELECT * FROM finish();
ROLLBACK;
