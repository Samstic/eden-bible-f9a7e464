CREATE INDEX IF NOT EXISTS circle_members_user_id_idx ON public.circle_members (user_id);
CREATE INDEX IF NOT EXISTS tournament_participants_user_id_idx ON public.tournament_participants (user_id);

CREATE OR REPLACE FUNCTION public.current_user_circle_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT cm.circle_id
  FROM public.circle_members AS cm
  WHERE cm.user_id = (SELECT auth.uid());
$function$;
REVOKE ALL ON FUNCTION public.current_user_circle_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_circle_ids() TO authenticated, service_role;

DROP POLICY IF EXISTS "Members can view circle members" ON public.circle_members;
CREATE POLICY "Circle members can view their circles"
  ON public.circle_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR circle_id IN (SELECT public.current_user_circle_ids())
  );

CREATE OR REPLACE FUNCTION public.get_public_leaderboard(
  p_view_mode text DEFAULT 'weekly',
  p_rank_filter text DEFAULT 'all'
)
RETURNS TABLE (
  user_id uuid,
  username text,
  is_bot boolean,
  total_manna integer,
  weekly_manna integer,
  current_rank text,
  last_week_rank text,
  games_played integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_view_mode NOT IN ('weekly', 'alltime') THEN
    RAISE EXCEPTION 'Invalid leaderboard view' USING ERRCODE = '22023';
  END IF;

  IF p_rank_filter IS NULL OR length(p_rank_filter) > 50 THEN
    RAISE EXCEPTION 'Invalid leaderboard filter' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
    SELECT le.user_id, le.username, le.is_bot, le.total_manna,
           le.weekly_manna, le.current_rank, le.last_week_rank, le.games_played
    FROM public.leaderboard_entries AS le
    WHERE p_rank_filter = 'all' OR le.current_rank = p_rank_filter
    ORDER BY
      CASE WHEN p_view_mode = 'weekly' THEN le.weekly_manna END DESC,
      CASE WHEN p_view_mode = 'alltime' THEN le.total_manna END DESC,
      le.user_id ASC
    LIMIT 100;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_public_leaderboard(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_leaderboard(text, text) TO authenticated;

DROP POLICY IF EXISTS "Leaderboard is publicly readable" ON public.leaderboard_entries;
DROP POLICY IF EXISTS "Admins can manage all entries" ON public.leaderboard_entries;
DROP POLICY IF EXISTS "Users can insert own entry" ON public.leaderboard_entries;
DROP POLICY IF EXISTS "Users can update own entry" ON public.leaderboard_entries;
CREATE POLICY "Users and admins can read own leaderboard rows"
  ON public.leaderboard_entries
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY "Users and admins can insert leaderboard rows"
  ON public.leaderboard_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id = (SELECT auth.uid()) AND is_bot = false)
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY "Users and admins can update leaderboard rows"
  ON public.leaderboard_entries
  FOR UPDATE
  TO authenticated
  USING (
    (user_id = (SELECT auth.uid()) AND is_bot = false)
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    (user_id = (SELECT auth.uid()) AND is_bot = false)
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY "Admins can delete leaderboard rows"
  ON public.leaderboard_entries
  FOR DELETE
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

DROP POLICY IF EXISTS "Participants are viewable" ON public.tournament_participants;
DROP POLICY IF EXISTS "Admins can manage participants" ON public.tournament_participants;
DROP POLICY IF EXISTS "Users can join tournaments" ON public.tournament_participants;
CREATE POLICY "Participants and admins can view tournament entries"
  ON public.tournament_participants
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY "Participants and admins can join tournaments"
  ON public.tournament_participants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY "Admins can update tournament entries"
  ON public.tournament_participants
  FOR UPDATE
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete tournament entries"
  ON public.tournament_participants
  FOR DELETE
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));