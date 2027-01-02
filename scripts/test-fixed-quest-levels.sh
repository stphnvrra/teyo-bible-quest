#!/usr/bin/env bash
# Run the fixed-level migrations and integration checks in a disposable cluster.
set -euo pipefail
cd "$(dirname "$0")/.."
bin="${PG_BIN:-}"
run_pg() { "${bin:+$bin/}$1" "${@:2}"; }
tmp="$(mktemp -d /tmp/teyo-fixed.XXXXXX)"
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
  sql -f "$migration" >/dev/null
done
sql -f supabase/tests/fixed_quest_levels.sql
sql -f supabase/tests/fixed_levels_high.sql
sql -f supabase/tests/matching_hearts.sql
sql -f supabase/tests/daily_login_rewards.sql
sql -f supabase/tests/quest_rls.sql
sql -f supabase/tests/security_roles.sql
sql -f supabase/tests/leaderboard_participation.sql
sql -f supabase/tests/launch_quiz_corrections.sql
sql -v review="$(cat content/bible-quest/launch-matching-review.json)" -f supabase/tests/launch_matching_review.sql
sql -f supabase/tests/launch_matching_references.sql
# Use installed pgTAP or a generated pgTAP SQL file without modifying the host installation.
if [ -n "${PGTAP_SQL:-}" ] || [ "$(sql -At -c "SELECT count(*) FROM pg_available_extensions WHERE name='pgtap'")" = 1 ]; then
  sql -c 'CREATE SCHEMA tap' >/dev/null
  if [ -n "${PGTAP_SQL:-}" ]; then
    PGOPTIONS='-c search_path=tap,public' sql -f "$PGTAP_SQL" >/dev/null
  else
    sql -c 'CREATE EXTENSION pgtap WITH SCHEMA tap' >/dev/null
  fi
  sql -At -f supabase/tests/fixed_levels_pgtap.sql > "$tmp/tap.log"
  cat "$tmp/tap.log"
  if grep -q '^not ok' "$tmp/tap.log" || ! grep -q '^1\.\.10$' "$tmp/tap.log" || [ "$(grep -c '^ok [0-9]' "$tmp/tap.log")" != 10 ]; then
    echo 'pgTAP assertions failed' >&2; exit 1
  fi
  sql -At -f supabase/tests/security_roles_pgtap.sql > "$tmp/security-tap.log"
  cat "$tmp/security-tap.log"
  if grep -q '^not ok' "$tmp/security-tap.log" || ! grep -q '^1\.\.8$' "$tmp/security-tap.log" || [ "$(grep -c '^ok [0-9]' "$tmp/security-tap.log")" != 8 ]; then
    echo 'Security pgTAP assertions failed' >&2; exit 1
  fi
else
  echo 'pgTAP unavailable; set PGTAP_SQL to a generated pgTAP SQL file to run TAP assertions.'
fi
sql -f supabase/tests/quest_concurrency_fixture.sql
# Independent connections exercise the database locks on simultaneous starts and answers.
start="SELECT public.quest_start('20000000-0000-4000-8000-000000000001','{\"kind\":\"quiz\",\"mode\":\"quiz\",\"level\":1}')->>'sessionId';"
sql -At -c "$start" > "$tmp/start-a" & first=$!
sql -At -c "$start" > "$tmp/start-b" & second=$!
wait "$first"; wait "$second"
cmp "$tmp/start-a" "$tmp/start-b"
sid="$(cat "$tmp/start-a")"
qid="$(sql -At -c "SELECT payload->0->>'id' FROM public.game_rounds WHERE session_id='$sid'")"
answer="SELECT public.quest_action('20000000-0000-4000-8000-000000000001','answer',jsonb_build_object('sessionId','$sid','questionId','$qid','selectedOptionId','a'))->>'xpEarned';"
sql -At -c "$answer" > "$tmp/answer-a" & first=$!
sql -At -c "$answer" > "$tmp/answer-b" & second=$!
wait "$first"; wait "$second"
test "$(cat "$tmp/answer-a" "$tmp/answer-b" | awk '{sum += $1} END {print sum}')" = 10
test "$(sql -At -c "SELECT count(*) FROM public.game_rounds WHERE user_id='20000000-0000-4000-8000-000000000001'")" = 1
test "$(sql -At -c "SELECT count(*) FROM public.user_answers WHERE session_id='$sid'")" = 1
echo 'Fixed-level PostgreSQL integration passed.'
