-- Speed (2026-12-08): the per-request session check (M1) also answers "must this account still
-- replace its temporary password?", in the same statement. The global TemporaryPasswordGuard then
-- needs no transaction of its own (one round trip instead of five). Nothing is cached: both answers
-- are read fresh on every request, so a revoked session still fails on the very next request.
--
-- Same pattern as auth_session_active(): owned by the NOLOGIN school_erp_auth_lookup role (RLS
-- still applies to it), pinned search_path, every name schema-qualified, a yes/no answer only.
-- The lookup role may read one more column (never the password hash), and only outside a school
-- context; the school reset path (school_reset_read, school context only) is unchanged.

GRANT SELECT (must_change_password) ON "credentials" TO school_erp_auth_lookup;
CREATE POLICY auth_lookup_must_change ON "credentials" FOR SELECT TO school_erp_auth_lookup
  USING (public.current_school_id() IS NULL);

-- True only for a live session of p_user_id whose account is still on a temporary password.
CREATE FUNCTION public.auth_session_must_change_password(p_session_id uuid, p_user_id uuid)
  RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT EXISTS (
      SELECT 1
      FROM public.sessions s
      JOIN public.credentials c ON c.user_id = s.user_id
      WHERE s.id = p_session_id
        AND s.user_id = p_user_id
        AND s.revoked_at IS NULL
        AND s.expires_at > pg_catalog.now()
        AND c.must_change_password
    )
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.auth_session_must_change_password(uuid, uuid) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.auth_session_must_change_password(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_session_must_change_password(uuid, uuid) TO school_erp_app;
