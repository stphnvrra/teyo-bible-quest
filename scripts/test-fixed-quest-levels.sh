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
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'SELECT NULL::uuid';
SQL
for migration in supabase/migrations/*.sql; do
  sql -f "$migration" >/dev/null
done
sql -f supabase/tests/fixed_quest_levels.sql
sql -f supabase/tests/daily_login_rewards.sql
echo 'Fixed-level PostgreSQL integration passed.'
