-- Admin workspaces (decision "Admin workspaces", 2026-12-03, docs/decisions.md).
-- Every Admin the Principal adds gets a school of its own: a new tenant row in "schools" whose
-- parent_school_id points at the Principal's main school. Classes, staff, students and every later
-- module live under that school_id, so the existing school RLS keeps each Admin's data apart.
-- Expand only: existing schools keep parent_school_id NULL and nothing about them changes.

ALTER TABLE "schools" ADD COLUMN "parent_school_id" UUID;
ALTER TABLE "schools"
  ADD CONSTRAINT "schools_parent_school_id_fkey" FOREIGN KEY ("parent_school_id")
  REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "schools_parent_school_id_idx" ON "schools"("parent_school_id");
ALTER TABLE "schools" ADD CONSTRAINT schools_parent_not_self CHECK (parent_school_id <> id);

-- school_open_admin_workspace(): the one narrow path that creates a school from a school context.
-- SECURITY DEFINER, owned by school_erp_auth_lookup (NOLOGIN, not a table owner, so RLS applies to
-- it), pinned search_path, EXECUTE for the app role only. It runs inside the Principal's school
-- context and re-checks in the database that:
--   - the current school is a main school (no parent), so workspaces never nest;
--   - p_actor is an active principal there holding staff.leadership.manage;
--   - every id in p_principal_ids is an active principal of the current school (it includes p_actor).
-- It only creates the workspace school (code from school_code_seq, address copied from the main
-- school) and gives those principals an active principal membership in it. The Admin account, its
-- membership and staff record are then created by the API in the new school's own context.
GRANT SELECT (parent_school_id, address_line, state, timezone) ON "schools" TO school_erp_auth_lookup;
GRANT INSERT (id, name, code, parent_school_id, status, address_line, city, state, pin_code, timezone,
  created_at, updated_at, created_by) ON "schools" TO school_erp_auth_lookup;
GRANT USAGE ON SEQUENCE public.school_code_seq TO school_erp_auth_lookup;
GRANT INSERT (id, school_id, user_id, role, status, created_at, updated_at, created_by)
  ON "school_memberships" TO school_erp_auth_lookup;

CREATE POLICY admin_workspace ON "schools" FOR INSERT TO school_erp_auth_lookup
  WITH CHECK (parent_school_id IS NOT NULL AND parent_school_id = public.current_school_id());
CREATE POLICY admin_workspace_principal ON "school_memberships" FOR INSERT TO school_erp_auth_lookup
  WITH CHECK (
    role = 'principal'
    AND status = 'active'
    AND EXISTS (
      SELECT 1 FROM public.schools s
      WHERE s.id = school_memberships.school_id AND s.parent_school_id = public.current_school_id()
    )
  );

CREATE FUNCTION public.school_open_admin_workspace(
  p_school_id uuid, p_name text, p_actor uuid, p_principal_ids uuid[], p_membership_ids uuid[]
)
  RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  DECLARE
    v_parent uuid := public.current_school_id();
    v_grand uuid;
    v_found boolean;
    v_address text;
    v_city text;
    v_state text;
    v_pin text;
    v_tz text;
    v_code text;
    v_i integer;
  BEGIN
    IF v_parent IS NULL THEN
      RAISE EXCEPTION 'no school context' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NOT public.school_actor_has_permission(p_actor, 'staff.leadership.manage')
      OR NOT EXISTS (
        SELECT 1 FROM public.school_memberships m
        WHERE m.school_id = v_parent AND m.user_id = p_actor
          AND m.role = 'principal' AND m.status = 'active'
      ) THEN
      RAISE EXCEPTION 'actor may not add Admin workspaces' USING ERRCODE = 'insufficient_privilege';
    END IF;

    SELECT true, s.parent_school_id, s.address_line, s.city, s.state, s.pin_code, s.timezone
      INTO v_found, v_grand, v_address, v_city, v_state, v_pin, v_tz
      FROM public.schools s WHERE s.id = v_parent;
    IF v_found IS NULL THEN
      RAISE EXCEPTION 'unknown school' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF v_grand IS NOT NULL THEN
      RAISE EXCEPTION 'workspaces are added from the main school' USING ERRCODE = 'check_violation';
    END IF;

    IF length(btrim(coalesce(p_name, ''))) = 0
      OR p_principal_ids IS NULL OR p_membership_ids IS NULL
      OR cardinality(p_principal_ids) <> cardinality(p_membership_ids)
      OR NOT (p_actor = ANY (p_principal_ids)) THEN
      RAISE EXCEPTION 'invalid workspace data' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (
      SELECT 1 FROM unnest(p_principal_ids) AS u(id)
      WHERE NOT EXISTS (
        SELECT 1 FROM public.school_memberships m
        WHERE m.school_id = v_parent AND m.user_id = u.id
          AND m.role = 'principal' AND m.status = 'active'
      )
    ) THEN
      RAISE EXCEPTION 'not a principal of this school' USING ERRCODE = 'check_violation';
    END IF;

    v_code := public.next_school_code();
    INSERT INTO public.schools (id, name, code, parent_school_id, status, address_line, city, state,
        pin_code, timezone, created_at, updated_at, created_by)
      VALUES (p_school_id, btrim(p_name), v_code, v_parent, 'active', v_address, v_city, v_state,
        v_pin, v_tz, now(), now(), p_actor);

    FOR v_i IN 1 .. cardinality(p_principal_ids) LOOP
      INSERT INTO public.school_memberships (id, school_id, user_id, role, status, created_at,
          updated_at, created_by)
        VALUES (p_membership_ids[v_i], p_school_id, p_principal_ids[v_i], 'principal', 'active',
          now(), now(), p_actor);
    END LOOP;
    RETURN v_code;
  END
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.school_open_admin_workspace(uuid, text, uuid, uuid[], uuid[]) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.school_open_admin_workspace(uuid, text, uuid, uuid[], uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.school_open_admin_workspace(uuid, text, uuid, uuid[], uuid[]) TO school_erp_app;
