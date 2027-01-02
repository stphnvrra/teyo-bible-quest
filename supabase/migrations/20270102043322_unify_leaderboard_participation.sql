-- Keep older clients on the same ranking policy as the current endpoint.
-- Legacy consent fields remain for historical records and are no longer consulted.
CREATE OR REPLACE FUNCTION public.get_leaderboard_page(p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  ranking jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  ranking := public.get_quest_leaderboard(p_limit, p_offset, 'all_time');
  RETURN ranking || jsonb_build_object('optedIn', true, 'noticeSeen', true);
END;
$$;
REVOKE ALL ON FUNCTION public.get_leaderboard_page(integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_page(integer,integer) TO authenticated, service_role;
