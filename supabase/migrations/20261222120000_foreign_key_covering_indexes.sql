-- Cover the five foreign keys reported as unindexed by the performance advisor.
-- Plain (not CONCURRENTLY) on purpose: the largest table (actions) has about
-- 6.4k rows / 11 MB, so the builds are sub-second and can share one transaction.
-- Each build blocks writes (not reads) on its table until COMMIT.
-- No partial indexes: none of these columns had NULLs in the planner statistics.

BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE INDEX IF NOT EXISTS action_comments_action_id_idx
  ON public.action_comments (action_id);

CREATE INDEX IF NOT EXISTS actions_user_id_idx
  ON public.actions (user_id);

CREATE INDEX IF NOT EXISTS notifications_action_id_idx
  ON public.notifications (action_id);

CREATE INDEX IF NOT EXISTS notifications_comment_id_idx
  ON public.notifications (comment_id);

CREATE INDEX IF NOT EXISTS strategy_operations_model_id_idx
  ON public.strategy_operations (model_id);

COMMIT;

-- ROLLBACK PLAN:
-- BEGIN;
-- SET LOCAL lock_timeout = '5s';
-- DROP INDEX IF EXISTS public.action_comments_action_id_idx;
-- DROP INDEX IF EXISTS public.actions_user_id_idx;
-- DROP INDEX IF EXISTS public.notifications_action_id_idx;
-- DROP INDEX IF EXISTS public.notifications_comment_id_idx;
-- DROP INDEX IF EXISTS public.strategy_operations_model_id_idx;
-- COMMIT;
