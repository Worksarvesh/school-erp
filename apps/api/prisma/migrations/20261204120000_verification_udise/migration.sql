-- A principal may claim a school from the national UDISE directory. No school row is created at
-- submit: the request keeps the UDISE code and a snapshot of the directory row, and approval finds
-- or creates the school (schools.udise_code is already UNIQUE; NULLs never collide).

-- AlterTable
ALTER TABLE "school_verification_requests" ADD COLUMN "udise_code" TEXT,
ADD COLUMN "udise_snapshot" JSONB;

-- Exactly one way to name the school: a schools row, a UDISE code (with its snapshot), or an
-- unlisted description. Approving a UDISE or unlisted request then points it at the school.
ALTER TABLE "school_verification_requests" DROP CONSTRAINT svr_school_or_proposed;
ALTER TABLE "school_verification_requests"
  ADD CONSTRAINT svr_school_or_proposed CHECK (
    (school_id IS NOT NULL AND udise_code IS NULL AND udise_snapshot IS NULL
      AND proposed_name IS NULL AND proposed_address IS NULL AND proposed_pin_code IS NULL)
    OR (
      udise_code IS NOT NULL AND udise_snapshot IS NOT NULL
      AND proposed_name IS NULL AND proposed_address IS NULL AND proposed_pin_code IS NULL
      AND (school_id IS NULL OR status = 'approved')
    )
    OR (
      udise_code IS NULL AND udise_snapshot IS NULL
      AND proposed_name IS NOT NULL AND proposed_address IS NOT NULL AND proposed_pin_code IS NOT NULL
      AND (school_id IS NULL OR status = 'approved')
    )
  );

-- Submit answers 409 already_registered when the UDISE school is on the platform with an active
-- principal. The principal cannot read schools or memberships, so this SECURITY DEFINER function
-- (owned by school_erp_auth_lookup, NOLOGIN, RLS applies) answers only that yes/no.
GRANT SELECT (udise_code) ON "schools" TO school_erp_auth_lookup;
CREATE POLICY auth_lookup_principals ON "school_memberships" FOR SELECT TO school_erp_auth_lookup
  USING (role = 'principal' AND status = 'active');

CREATE FUNCTION public.udise_school_has_principal(p_udise_code text) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT EXISTS (
      SELECT 1 FROM public.schools s
      JOIN public.school_memberships m ON m.school_id = s.id
      WHERE s.udise_code = p_udise_code AND m.role = 'principal' AND m.status = 'active'
    )
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.udise_school_has_principal(text) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.udise_school_has_principal(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.udise_school_has_principal(text) TO school_erp_app;
