-- Evaluate auth.uid() once per statement instead of once per row in the ten RLS
-- policies reported by the performance advisor (auth_rls_initplan).
-- Only `auth.uid()` became `(SELECT auth.uid())`. Command, roles, USING and
-- WITH CHECK logic are the live production definitions read on 2026-12-22.
-- actions_update_policy keeps its USING (can_access_action(id)) untouched.
-- actions_select_policy still authorizes from the row's own columns, as INSERT
-- ... RETURNING requires.
--
-- ALTER POLICY takes a brief ACCESS EXCLUSIVE lock on each table; lock_timeout
-- aborts the whole transaction instead of queueing behind a long query.
--
-- BEFORE APPLYING: the live policies must still be the ones reviewed here. This
-- must return 17 and f163c95e4b06221bca1e9429b20801e4; otherwise stop and review.
-- After applying, run the same query: the expected value is
-- fbc5e417f39296dcec1c0222729eb118 (the rollback returns the first one).
--   SELECT count(*), md5(string_agg(tablename||'|'||policyname||'|'||permissive
--     ||'|'||roles::text||'|'||cmd||'|'||coalesce(qual,'')||'|'
--     ||coalesce(with_check,''), E'\n'
--     ORDER BY tablename COLLATE "C", policyname COLLATE "C"))
--   FROM pg_policies WHERE schemaname = 'public' AND tablename IN
--     ('actions','action_comments','notifications','partners','people');

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER POLICY actions_select_policy ON public.actions
  USING (
    public.is_active_admin()
    OR (
      public.is_active_member()
      AND responsibles::text[] @> ARRAY[(SELECT auth.uid())::text]
      AND EXISTS (
        SELECT 1 FROM public.partners p
        WHERE p.archived = false
          AND p.slug = ANY (actions.partners)
          AND p.users_ids::text[] @> ARRAY[(SELECT auth.uid())::text]
      )
    )
  );

ALTER POLICY actions_insert_policy ON public.actions
  WITH CHECK (
    public.is_active_admin()
    OR (
      public.is_active_member()
      AND responsibles::text[] @> ARRAY[(SELECT auth.uid())::text]
      AND EXISTS (
        SELECT 1 FROM public.partners p
        WHERE p.archived = false
          AND p.slug = ANY (actions.partners)
          AND p.users_ids::text[] @> ARRAY[(SELECT auth.uid())::text]
      )
    )
  );

ALTER POLICY actions_update_policy ON public.actions
  WITH CHECK (
    public.is_active_admin()
    OR (
      public.is_active_member()
      AND responsibles::text[] @> ARRAY[(SELECT auth.uid())::text]
      AND EXISTS (
        SELECT 1 FROM public.partners p
        WHERE p.archived = false
          AND p.slug = ANY (actions.partners)
          AND p.users_ids::text[] @> ARRAY[(SELECT auth.uid())::text]
      )
    )
  );

ALTER POLICY comments_insert_policy ON public.action_comments
  WITH CHECK (
    public.can_access_action(action_id)
    AND author_id = (SELECT auth.uid())::text
  );

ALTER POLICY comments_update_policy ON public.action_comments
  USING (
    public.can_access_action(action_id)
    AND (public.is_active_admin() OR author_id = (SELECT auth.uid())::text)
  )
  WITH CHECK (
    public.can_access_action(action_id)
    AND (public.is_active_admin() OR author_id = (SELECT auth.uid())::text)
  );

ALTER POLICY comments_delete_policy ON public.action_comments
  USING (
    public.can_access_action(action_id)
    AND (public.is_active_admin() OR author_id = (SELECT auth.uid())::text)
  );

ALTER POLICY notifications_read_recipient ON public.notifications
  USING (
    public.is_active_member()
    AND recipient_id = (SELECT auth.uid())
    AND public.can_access_action(action_id)
  );

ALTER POLICY notifications_mark_recipient ON public.notifications
  USING (
    public.is_active_member()
    AND recipient_id = (SELECT auth.uid())
    AND public.can_access_action(action_id)
  )
  WITH CHECK (
    public.is_active_member()
    AND recipient_id = (SELECT auth.uid())
    AND public.can_access_action(action_id)
  );

ALTER POLICY partners_select_policy ON public.partners
  USING (
    public.is_active_admin()
    OR (
      public.is_active_member()
      AND archived = false
      AND users_ids::text[] @> ARRAY[(SELECT auth.uid())::text]
    )
  );

ALTER POLICY people_update_self_or_admin ON public.people
  USING (
    public.is_active_admin()
    OR (public.is_active_member() AND user_id::text = (SELECT auth.uid())::text)
  )
  WITH CHECK (
    public.is_active_admin()
    OR (
      public.is_active_member()
      AND user_id::text = (SELECT auth.uid())::text
      AND admin = false
    )
  );

COMMIT;

-- ROLLBACK PLAN (exact production definitions before this migration):
-- BEGIN;
--
-- SET LOCAL lock_timeout = '5s';
--
-- ALTER POLICY actions_select_policy ON public.actions
--   USING (
--     public.is_active_admin()
--     OR (
--       public.is_active_member()
--       AND responsibles::text[] @> ARRAY[auth.uid()::text]
--       AND EXISTS (
--         SELECT 1 FROM public.partners p
--         WHERE p.archived = false
--           AND p.slug = ANY (actions.partners)
--           AND p.users_ids::text[] @> ARRAY[auth.uid()::text]
--       )
--     )
--   );
--
-- ALTER POLICY actions_insert_policy ON public.actions
--   WITH CHECK (
--     public.is_active_admin()
--     OR (
--       public.is_active_member()
--       AND responsibles::text[] @> ARRAY[auth.uid()::text]
--       AND EXISTS (
--         SELECT 1 FROM public.partners p
--         WHERE p.archived = false
--           AND p.slug = ANY (actions.partners)
--           AND p.users_ids::text[] @> ARRAY[auth.uid()::text]
--       )
--     )
--   );
--
-- ALTER POLICY actions_update_policy ON public.actions
--   WITH CHECK (
--     public.is_active_admin()
--     OR (
--       public.is_active_member()
--       AND responsibles::text[] @> ARRAY[auth.uid()::text]
--       AND EXISTS (
--         SELECT 1 FROM public.partners p
--         WHERE p.archived = false
--           AND p.slug = ANY (actions.partners)
--           AND p.users_ids::text[] @> ARRAY[auth.uid()::text]
--       )
--     )
--   );
--
-- ALTER POLICY comments_insert_policy ON public.action_comments
--   WITH CHECK (
--     public.can_access_action(action_id)
--     AND author_id = auth.uid()::text
--   );
--
-- ALTER POLICY comments_update_policy ON public.action_comments
--   USING (
--     public.can_access_action(action_id)
--     AND (public.is_active_admin() OR author_id = auth.uid()::text)
--   )
--   WITH CHECK (
--     public.can_access_action(action_id)
--     AND (public.is_active_admin() OR author_id = auth.uid()::text)
--   );
--
-- ALTER POLICY comments_delete_policy ON public.action_comments
--   USING (
--     public.can_access_action(action_id)
--     AND (public.is_active_admin() OR author_id = auth.uid()::text)
--   );
--
-- ALTER POLICY notifications_read_recipient ON public.notifications
--   USING (
--     public.is_active_member()
--     AND recipient_id = auth.uid()
--     AND public.can_access_action(action_id)
--   );
--
-- ALTER POLICY notifications_mark_recipient ON public.notifications
--   USING (
--     public.is_active_member()
--     AND recipient_id = auth.uid()
--     AND public.can_access_action(action_id)
--   )
--   WITH CHECK (
--     public.is_active_member()
--     AND recipient_id = auth.uid()
--     AND public.can_access_action(action_id)
--   );
--
-- ALTER POLICY partners_select_policy ON public.partners
--   USING (
--     public.is_active_admin()
--     OR (
--       public.is_active_member()
--       AND archived = false
--       AND users_ids::text[] @> ARRAY[auth.uid()::text]
--     )
--   );
--
-- ALTER POLICY people_update_self_or_admin ON public.people
--   USING (
--     public.is_active_admin()
--     OR (public.is_active_member() AND user_id::text = auth.uid()::text)
--   )
--   WITH CHECK (
--     public.is_active_admin()
--     OR (
--       public.is_active_member()
--       AND user_id::text = auth.uid()::text
--       AND admin = false
--     )
--   );
--
-- COMMIT;
