#!/usr/bin/env bash
# Exercise the real migrations and RPCs in a disposable local PostgreSQL cluster.
set -euo pipefail
cd "$(dirname "$0")/.."
bin="${PG_BIN:-}"
run_pg() { "${bin:+$bin/}$1" "${@:2}"; }
tmp="$(mktemp -d /tmp/teyo-unlocks.XXXXXX)"
mkdir "$tmp/socket"
started=0
cleanup() {
  if [ "$started" = 1 ]; then run_pg pg_ctl -D "$tmp/data" -m immediate stop >/dev/null 2>&1 || true; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
run_pg initdb -D "$tmp/data" -A trust --no-locale >/dev/null
run_pg pg_ctl -D "$tmp/data" -l "$tmp/server.log" -o "-F -c listen_addresses='' -k $tmp/socket" start >/dev/null
started=1
sql() { run_pg psql -X -q -v ON_ERROR_STOP=1 -h "$tmp/socket" -d postgres "$@"; }
sql <<'SQL'
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'SELECT NULL::uuid';
SQL
for migration in supabase/migrations/*.sql; do
  echo "Applying $(basename "$migration")"
  sql -f "$migration" >/dev/null
done
sql <<'SQL'
INSERT INTO auth.users(id,email) VALUES ('10000000-0000-0000-0000-000000000001','fixture@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('10000000-0000-0000-0000-000000000001','fixture_user');
INSERT INTO public.questions(id,type,testament,book,topic,difficulty,question_text,options,correct_option_id,explanation,scripture_reference,review_status)
VALUES ('20000000-0000-0000-0000-000000000001','multiple_choice','old','Genesis','test','easy','Fixture',
  '[{"id":"a","text":"A"},{"id":"b","text":"B"}]','a','Fixture','Genesis 1','approved');
CREATE TABLE public.test_rounds(label text PRIMARY KEY, id uuid);
DO $test$
DECLARE
  u uuid := '10000000-0000-0000-0000-000000000001';
  q text := '20000000-0000-0000-0000-000000000001';
  payload jsonb;
  a jsonb;
  sid uuid;
BEGIN
  payload := jsonb_build_object('kind','quiz','mode','quiz','level',1,'payload',
    jsonb_build_array(jsonb_build_object('id',q,'type','multiple_choice',
      'options','[{"id":"a","text":"A"},{"id":"b","text":"B"}]'::jsonb,
      'correct_option_id','a','explanation','Fixture','scripture_reference','Genesis 1')));
  a := public.quest_start(u,payload);
  sid := (a->>'sessionId')::uuid;
  INSERT INTO public.test_rounds VALUES ('first',sid);
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q,'selectedOptionId','a'));
  a := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF a->>'unlockedLevel' IS DISTINCT FROM '2' OR a->>'nextLevel' IS DISTINCT FROM '2' THEN
    RAISE EXCEPTION 'First pass did not unlock: %',a;
  END IF;
  a := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF a ? 'unlockedLevel' OR (a->>'completionBonus')::integer <> 0 THEN
    RAISE EXCEPTION 'Retry repeated event or bonus: %',a;
  END IF;
  a := public.quest_start(u,payload);
  sid := (a->>'sessionId')::uuid;
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q,'selectedOptionId','a'));
  a := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF a ? 'unlockedLevel' OR a->>'nextLevel' IS DISTINCT FROM '2' THEN
    RAISE EXCEPTION 'Replay returned wrong event or navigation: %',a;
  END IF;
  a := public.quest_start(u,payload);
  sid := (a->>'sessionId')::uuid;
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q,'selectedOptionId','b'));
  a := public.quest_action(u,'complete',jsonb_build_object('sessionId',sid));
  IF a ? 'unlockedLevel' OR (a->>'passed')::boolean THEN
    RAISE EXCEPTION 'Failed attempt returned unlock: %',a;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.quest_progress WHERE user_id=u AND mode='quiz' AND level=1 AND passed) THEN
    RAISE EXCEPTION 'Replay removed progress';
  END IF;
  -- Make two distinct completed-answer rounds for a previously unpassed level.
  UPDATE public.quest_progress SET passed=true WHERE user_id=u AND mode='quiz' AND level=1;
  a := public.game_action(u,'start',payload || '{"level":2}'::jsonb);
  sid := (a->>'sessionId')::uuid;
  INSERT INTO public.test_rounds VALUES ('concurrent-a',sid);
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q,'selectedOptionId','a'));
  a := public.game_action(u,'start',payload || '{"level":2}'::jsonb);
  sid := (a->>'sessionId')::uuid;
  INSERT INTO public.test_rounds VALUES ('concurrent-b',sid);
  PERFORM public.quest_action(u,'answer',jsonb_build_object('sessionId',sid,'questionId',q,'selectedOptionId','a'));
END $test$;
SQL
sql -At >"$tmp/a" <<'SQL' &
BEGIN;
SELECT public.quest_action('10000000-0000-0000-0000-000000000001','complete',jsonb_build_object('sessionId',id))->>'unlockedLevel' FROM public.test_rounds WHERE label='concurrent-a';
SELECT pg_sleep(1);
COMMIT;
SQL
first=$!
sleep 0.2
sql -At >"$tmp/b" <<'SQL' &
SELECT coalesce(public.quest_action('10000000-0000-0000-0000-000000000001','complete',jsonb_build_object('sessionId',id))->>'unlockedLevel','none') FROM public.test_rounds WHERE label='concurrent-b';
SQL
second=$!
wait "$first"
wait "$second"
grep -qx '3' "$tmp/a"
grep -qx 'none' "$tmp/b"
echo 'PostgreSQL quest unlock integration passed: first pass, retry, replay, failure and concurrent completions.'
