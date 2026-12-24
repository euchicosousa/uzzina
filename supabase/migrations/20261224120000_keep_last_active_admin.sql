-- Refuses any change that would leave the agency without an active admin
-- (public.people with admin = true and visible = true): removing the admin
-- role, deactivating or deleting the last one.
--
-- Applied to production (uzzina) on 2026-12-24 as 20261224120924.

BEGIN;
SET LOCAL lock_timeout = '5s';

-- SECURITY DEFINER: the count must not depend on what the caller can read.
CREATE FUNCTION public.keep_last_active_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Serializes removals, so two admins cannot remove each other at once.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('public.people:last_active_admin', 0)
  );
  IF NOT EXISTS (SELECT 1 FROM public.people WHERE admin AND visible) THEN
    RAISE EXCEPTION 'LAST_ACTIVE_ADMIN' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.keep_last_active_admin()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER trg_people_keep_last_admin_update
AFTER UPDATE ON public.people
FOR EACH ROW
WHEN (OLD.admin AND OLD.visible AND NOT (NEW.admin AND NEW.visible))
EXECUTE FUNCTION public.keep_last_active_admin();

CREATE TRIGGER trg_people_keep_last_admin_delete
AFTER DELETE ON public.people
FOR EACH ROW
WHEN (OLD.admin AND OLD.visible)
EXECUTE FUNCTION public.keep_last_active_admin();

COMMIT;

-- ROLLBACK PLAN
-- BEGIN;
-- DROP TRIGGER trg_people_keep_last_admin_update ON public.people;
-- DROP TRIGGER trg_people_keep_last_admin_delete ON public.people;
-- DROP FUNCTION public.keep_last_active_admin();
-- COMMIT;
