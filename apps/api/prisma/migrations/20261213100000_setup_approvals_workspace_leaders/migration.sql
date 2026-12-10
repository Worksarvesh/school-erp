-- Phase 2 approvals (decided by the user 2026-12-09; docs/decisions.md "Setup changes go through
-- approval" and "Vice Principals in Admin workspaces").

-- 1. Permissions --------------------------------------------------------------------------------
-- The Admin no longer writes academic setup directly: academics.manage stays with the Principal,
-- and the Admin asks through approvals (setup_change, academic_year, timetable requests).
-- Syllabus drafts stay direct for the Admin through syllabus.edit; publish/unpublish stay on
-- academics.manage (an Admin publishes through a setup_change request).
INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a256f8-715d-7433-82fa-b2c79b4c41f8', 'academics.request_change',
   'Request academic setup, academic year and timetable changes through approval', false),
  ('01a256f8-715e-7b47-b2af-eb937b4cc1bb', 'syllabus.edit',
   'Create, import, edit, reorder and delete unpublished syllabus drafts', false);
INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a256f8-715e-76af-a8e2-9049a0f78908', 'principal', '01a256f8-715d-7433-82fa-b2c79b4c41f8'),
  ('01a256f8-715e-7c71-91e4-7378a4769c19', 'school_admin', '01a256f8-715d-7433-82fa-b2c79b4c41f8'),
  ('01a256f8-715e-7d4a-9d63-db98a6cec577', 'principal', '01a256f8-715e-7b47-b2af-eb937b4cc1bb'),
  ('01a256f8-715e-7a42-8e2c-7a4d61009560', 'school_admin', '01a256f8-715e-7b47-b2af-eb937b4cc1bb');
DELETE FROM "role_permissions"
  WHERE "role" = 'school_admin'
    AND "permission_id" = (SELECT "id" FROM "permissions" WHERE "key" = 'academics.manage');
-- A per-member grant must never hand academics.manage back to an Admin: the grants trigger already
-- refuses non-grantable keys; pin both setup keys as never grantable and close any open grant of
-- them (none is expected).
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_setup_keys_not_grantable"
  CHECK (NOT ("grantable" AND "key" IN ('academics.manage', 'academics.request_change')));
UPDATE "user_permission_grants" g
  SET "revoked_at" = now(), "revoked_by" = g."granted_by",
      "revoke_reason" = 'academics.manage is not grantable (setup changes go through approval)'
  WHERE g."revoked_at" IS NULL
    AND g."permission_id" IN (
      SELECT "id" FROM "permissions" WHERE "key" IN ('academics.manage', 'academics.request_change')
    );

-- 2. Leaders mirrored into Admin workspaces ------------------------------------------------------
-- Every active Principal and Vice Principal of a main school holds the same role in each of its
-- Admin workspaces; a suspended one is suspended there too, in the same statement. The mirror is
-- a trigger, so every path that adds or (de)activates a leader (staff module, approvals apply,
-- platform verification) keeps the workspaces in step.

-- Database-side UUIDv7 for rows the database itself creates (mirrored memberships). App code keeps
-- generating its own ids.
CREATE FUNCTION public.db_uuidv7() RETURNS uuid
  LANGUAGE sql VOLATILE
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT (lpad(to_hex((extract(epoch FROM clock_timestamp()) * 1000)::bigint), 12, '0')
      || '7' || substr(md5(random()::text), 1, 3)
      || to_hex(8 + floor(random() * 4)::int) || substr(md5(random()::text), 1, 3)
      || substr(md5(random()::text), 1, 12))::uuid
  $$;
REVOKE ALL ON FUNCTION public.db_uuidv7() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.db_uuidv7() TO school_erp_auth_lookup;

-- school_erp_auth_lookup (NOLOGIN, RLS applies to it) may read leader memberships of any school
-- (user_id, school_id, role, status only: the existing column grant) and change only the status of
-- a workspace leader row, and only to the status the same user has in the parent school.
GRANT UPDATE (status, updated_at) ON "school_memberships" TO school_erp_auth_lookup;
CREATE POLICY auth_lookup_leaders ON "school_memberships" FOR SELECT TO school_erp_auth_lookup
  USING (role IN ('principal', 'vice_principal'));
CREATE POLICY workspace_leader_mirror ON "school_memberships" FOR INSERT TO school_erp_auth_lookup
  WITH CHECK (
    role IN ('principal', 'vice_principal')
    AND EXISTS (
      SELECT 1 FROM public.schools s
      JOIN public.school_memberships p ON p.school_id = s.parent_school_id
      WHERE s.id = school_memberships.school_id AND p.user_id = school_memberships.user_id
        AND p.role = school_memberships.role AND p.status = school_memberships.status
    )
  );
CREATE POLICY workspace_leader_mirror_status ON "school_memberships" FOR UPDATE TO school_erp_auth_lookup
  USING (
    role IN ('principal', 'vice_principal')
    AND EXISTS (
      SELECT 1 FROM public.schools s
      WHERE s.id = school_memberships.school_id AND s.parent_school_id IS NOT NULL
    )
  )
  WITH CHECK (
    role IN ('principal', 'vice_principal')
    AND EXISTS (
      SELECT 1 FROM public.schools s
      JOIN public.school_memberships p ON p.school_id = s.parent_school_id
      WHERE s.id = school_memberships.school_id AND p.user_id = school_memberships.user_id
        AND p.role = school_memberships.role AND p.status = school_memberships.status
    )
  );

CREATE FUNCTION public.school_mirror_leader_to_workspaces() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  BEGIN
    IF NEW.role NOT IN ('principal', 'vice_principal')
      OR (TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status) THEN
      RETURN NULL;
    END IF;
    -- Workspaces never nest, so the writes below (rows of a workspace) mirror nothing further.
    UPDATE public.school_memberships m
      SET status = NEW.status, updated_at = now()
      FROM public.schools w
      WHERE w.parent_school_id = NEW.school_id AND m.school_id = w.id
        AND m.user_id = NEW.user_id AND m.role = NEW.role AND m.status <> NEW.status;
    IF NEW.status = 'active' THEN
      INSERT INTO public.school_memberships (id, school_id, user_id, role, status, created_at,
          updated_at, created_by)
        SELECT public.db_uuidv7(), w.id, NEW.user_id, NEW.role, 'active', now(), now(),
          NEW.created_by
        FROM public.schools w
        WHERE w.parent_school_id = NEW.school_id
          AND NOT EXISTS (
            SELECT 1 FROM public.school_memberships m
            WHERE m.school_id = w.id AND m.user_id = NEW.user_id AND m.role = NEW.role
          );
    END IF;
    RETURN NULL;
  END
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.school_mirror_leader_to_workspaces() OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.school_mirror_leader_to_workspaces() FROM PUBLIC;

CREATE TRIGGER school_memberships_mirror_leaders
  AFTER INSERT OR UPDATE OF status ON "school_memberships"
  FOR EACH ROW EXECUTE FUNCTION public.school_mirror_leader_to_workspaces();

-- 3. New workspaces also get the main school's active Vice Principals ------------------------------
-- Same signature, checks and principal copy as before; only the Vice Principal copy is new.
CREATE OR REPLACE FUNCTION public.school_open_admin_workspace(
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
    INSERT INTO public.school_memberships (id, school_id, user_id, role, status, created_at,
        updated_at, created_by)
      SELECT public.db_uuidv7(), p_school_id, m.user_id, 'vice_principal', 'active', now(), now(),
        p_actor
      FROM public.school_memberships m
      WHERE m.school_id = v_parent AND m.role = 'vice_principal' AND m.status = 'active';
    RETURN v_code;
  END
  $$;

-- 4. Backfill existing workspaces (runs as the migration owner) -----------------------------------
-- Add every active leader of the parent school that the workspace lacks, then align statuses.
INSERT INTO "school_memberships" ("id", "school_id", "user_id", "role", "status", "created_at",
    "updated_at", "created_by")
  SELECT public.db_uuidv7(), w.id, p.user_id, p.role, 'active', now(), now(), p.created_by
  FROM "schools" w
  JOIN "school_memberships" p ON p.school_id = w.parent_school_id
  WHERE p.role IN ('principal', 'vice_principal') AND p.status = 'active'
    AND NOT EXISTS (
      SELECT 1 FROM "school_memberships" m
      WHERE m.school_id = w.id AND m.user_id = p.user_id AND m.role = p.role
    );
UPDATE "school_memberships" m
  SET "status" = p.status, "updated_at" = now()
  FROM "schools" w, "school_memberships" p
  WHERE m.school_id = w.id AND p.school_id = w.parent_school_id
    AND p.user_id = m.user_id AND p.role = m.role
    AND m.role IN ('principal', 'vice_principal') AND m.status <> p.status;
