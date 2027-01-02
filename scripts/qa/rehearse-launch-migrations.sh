#!/usr/bin/env bash
# Rehearse against a read-only question snapshot in a disposable local cluster.
set -euo pipefail
cd "$(dirname "$0")/../.."
snapshot="${1:?Pass a local JSON snapshot of questions, levels and items}"
test -f "$snapshot"
bin="${PG_BIN:-}"
run_pg() { "${bin:+$bin/}$1" "${@:2}"; }
tmp="$(mktemp -d /tmp/teyo-rehearsal.XXXXXX)"
mkdir "$tmp/socket"
started=0
cleanup() {
  if [ "$started" = 1 ]; then run_pg pg_ctl -D "$tmp/data" -m immediate stop >/dev/null 2>&1 || true; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
run_pg initdb -D "$tmp/data" -A trust --no-locale -E UTF8 >/dev/null
run_pg pg_ctl -D "$tmp/data" -l "$tmp/server.log" -o "-F -c listen_addresses='' -k $tmp/socket" start >/dev/null
started=1
sql() { run_pg psql -X -q -v ON_ERROR_STOP=1 -h "$tmp/socket" -d postgres "$@"; }
sql <<'SQL'
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO authenticated,anon,service_role;
SQL
for migration in supabase/migrations/*.sql; do
  case "$migration" in
    *20270102043245_*|*20270102043316_*|*20270102043322_*|*20270102043327_*|*20270102043332_*|*20270102054608_*) continue ;;
  esac
  sql -f "$migration" >/dev/null
done
sql -v snapshot="$(cat "$snapshot")" <<'SQL'
INSERT INTO public.questions SELECT * FROM jsonb_populate_recordset(NULL::public.questions, :'snapshot'::jsonb->'questions');
INSERT INTO public.fixed_quest_levels SELECT * FROM jsonb_populate_recordset(NULL::public.fixed_quest_levels, :'snapshot'::jsonb->'levels');
INSERT INTO public.fixed_quest_items SELECT * FROM jsonb_populate_recordset(NULL::public.fixed_quest_items, :'snapshot'::jsonb->'items');
INSERT INTO auth.users(id,email) VALUES ('30000000-0000-4000-8000-000000000005','rehearsal@example.invalid');
INSERT INTO public.profiles(id,username) VALUES ('30000000-0000-4000-8000-000000000005','rehearsal_test');
DO $$ BEGIN
  PERFORM public.quest_start('30000000-0000-4000-8000-000000000005','{"kind":"matching","level":1}');
END $$;
CREATE TABLE public.rehearsal_rounds AS SELECT session_id,payload FROM public.game_rounds;
SQL
for migration in supabase/migrations/20270102043245_*.sql supabase/migrations/202701020433{16,22,27,32}_*.sql supabase/migrations/20270102054608_*.sql; do
  sql -f "$migration" >/dev/null
done
sql <<'SQL'
DO $$
DECLARE
  board jsonb;
  pair jsonb;
  response jsonb;
BEGIN
  IF (SELECT count(*) FROM public.fixed_quest_items WHERE mode='matching'
    AND nullif(content->>'reference','') IS NOT NULL AND nullif(content->>'explanation','') IS NOT NULL) <> 114
    THEN RAISE EXCEPTION 'Missing matching feedback'; END IF;
  IF EXISTS (SELECT 1 FROM public.fixed_quest_items i JOIN public.questions q ON q.id=i.source_question_id
    WHERE i.mode='matching' AND (
      q.match_pairs->(i.source_pair_index-1)->>'reference' IS DISTINCT FROM i.content->>'reference'
      OR q.match_pairs->(i.source_pair_index-1)->>'explanation' IS DISTINCT FROM i.content->>'explanation'
    )) THEN RAISE EXCEPTION 'Source feedback differs from snapshot'; END IF;
  IF EXISTS (SELECT 1 FROM public.rehearsal_rounds old JOIN public.game_rounds r USING(session_id)
    WHERE old.payload IS DISTINCT FROM r.payload) THEN RAISE EXCEPTION 'Existing round changed'; END IF;
  IF (SELECT count(*) FROM public.fixed_quest_items i JOIN (VALUES
      (10,6,'1 Chronicles 23:24-30'),
      (12,4,'Genesis 1:1; Genesis 17:1-8'),
      (16,1,'Esther 8:3-8; Esther 9:20-22')
    ) AS f(level,position,reference) ON i.level=f.level AND i.position=f.position
    WHERE i.mode='matching' AND i.content->>'reference'=f.reference) <> 3
    THEN RAISE EXCEPTION 'Refined references missing'; END IF;
  IF (SELECT count(*) FROM public.fixed_quest_items WHERE mode='quiz' AND level=2
    AND source_question_id IN ('0d0974ee-4b1a-483c-963f-c4e85b52ee54','1f9c484d-872c-4222-8319-e4f0d062ca64','07666bcb-1e8d-4124-a585-c0e7a5a3911e')
    AND content->>'correct_option_id'='a') <> 3 THEN RAISE EXCEPTION 'Quiz correction missing'; END IF;
  IF NOT (public.validate_fixed_quest_levels()->>'valid')::boolean THEN
    RAISE EXCEPTION 'Published level validation failed after migration';
  END IF;
  INSERT INTO auth.users(id,email) VALUES ('30000000-0000-4000-8000-000000000006','new-round@example.invalid');
  INSERT INTO public.profiles(id,username) VALUES ('30000000-0000-4000-8000-000000000006','new_round_test');
  board := public.quest_start('30000000-0000-4000-8000-000000000006','{"kind":"matching","level":1}');
  SELECT payload->0 INTO pair FROM public.game_rounds WHERE session_id=(board->>'sessionId')::uuid;
  IF pair->>'reference' <> 'Daniel 6:10' OR pair->>'explanation' IS NULL THEN
    RAISE EXCEPTION 'New round lacks reviewed feedback';
  END IF;
  response := public.quest_action('30000000-0000-4000-8000-000000000006','answer',jsonb_build_object(
    'kind','matching','sessionId',board->>'sessionId','leftId',pair->>'leftId',
    'rightId',pair->>'rightId','submissionId',gen_random_uuid()));
  IF NOT (response->>'matched')::boolean THEN RAISE EXCEPTION 'Reviewed pair did not score'; END IF;
END $$;
SQL
echo "Hosted snapshot migration rehearsal passed."
