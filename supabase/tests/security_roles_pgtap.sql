-- Capture actual role results, then assert them as the test owner with pgTAP.
-- Execute only in the disposable test cluster. All fixtures roll back.
BEGIN;
SET LOCAL search_path = tap, public;
INSERT INTO auth.users(id,email) VALUES
  ('35000000-0000-4000-8000-000000000001','tap-a@example.invalid'),
  ('35000000-0000-4000-8000-000000000002','tap-b@example.invalid');
INSERT INTO public.profiles(id,username,is_admin) VALUES
  ('35000000-0000-4000-8000-000000000001','tap_player_a',false),
  ('35000000-0000-4000-8000-000000000002','tap_player_b',false);
CREATE TEMP TABLE role_results(name text PRIMARY KEY, value bigint NOT NULL);
GRANT INSERT, SELECT ON pg_temp.role_results TO anon, authenticated;
GRANT SELECT ON public.profiles TO anon, authenticated;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','35000000-0000-4000-8000-000000000001',true);
INSERT INTO pg_temp.role_results SELECT 'own_read',count(*) FROM public.profiles WHERE id=auth.uid();
INSERT INTO pg_temp.role_results SELECT 'other_read',count(*) FROM public.profiles WHERE id='35000000-0000-4000-8000-000000000002';
WITH changed AS (UPDATE public.profiles SET display_name='Updated' WHERE id=auth.uid() RETURNING id)
  INSERT INTO pg_temp.role_results SELECT 'own_update',count(*) FROM changed;
WITH changed AS (UPDATE public.profiles SET display_name='Tampered' WHERE id='35000000-0000-4000-8000-000000000002' RETURNING id)
  INSERT INTO pg_temp.role_results SELECT 'other_update',count(*) FROM changed;
INSERT INTO pg_temp.role_results VALUES
  ('admin_update',has_column_privilege(current_user,'public.profiles','is_admin','UPDATE')::int),
  ('xp_insert',has_table_privilege(current_user,'public.xp_transactions','INSERT')::int),
  ('admin_status',public.is_admin()::int);
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
INSERT INTO pg_temp.role_results SELECT 'anon_read',count(*) FROM public.profiles;
RESET ROLE;
SELECT plan(8);
SELECT is((SELECT value FROM role_results WHERE name='own_read'),1::bigint,'player reads own profile');
SELECT is((SELECT value FROM role_results WHERE name='other_read'),0::bigint,'player cannot read another profile');
SELECT is((SELECT value FROM role_results WHERE name='own_update'),1::bigint,'own update affects one row');
SELECT is((SELECT value FROM role_results WHERE name='other_update'),0::bigint,'cross-account update affects zero rows');
SELECT is((SELECT value FROM role_results WHERE name='admin_update'),0::bigint,'player cannot update admin flag');
SELECT is((SELECT value FROM role_results WHERE name='xp_insert'),0::bigint,'player cannot insert XP');
SELECT is((SELECT value FROM role_results WHERE name='admin_status'),0::bigint,'player is not an administrator');
SELECT is((SELECT value FROM role_results WHERE name='anon_read'),0::bigint,'anonymous user cannot read profiles');
SELECT * FROM finish();
ROLLBACK;
