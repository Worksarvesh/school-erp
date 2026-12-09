-- Security hardening M1 (2026-12-08): every signed-in request checks that its access token's session
-- is still live, so logout, revoke-session, logout-all, password resets and a disabled user take
-- effect at once instead of when the 15-minute token expires.
--
-- One narrow SECURITY DEFINER function, the same pattern as auth_find_session_user(): owned by the
-- NOLOGIN school_erp_auth_lookup role (RLS still applies to it), pinned search_path, every name
-- schema-qualified, a yes/no answer only. Primary-key lookups on sessions and users.

GRANT SELECT (revoked_at, expires_at) ON "sessions" TO school_erp_auth_lookup;

CREATE FUNCTION public.auth_session_active(p_session_id uuid, p_user_id uuid)
  RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT EXISTS (
      SELECT 1
      FROM public.sessions s
      JOIN public.users u ON u.id = s.user_id
      WHERE s.id = p_session_id
        AND s.user_id = p_user_id
        AND s.revoked_at IS NULL
        AND s.expires_at > pg_catalog.now()
        AND u.status = 'active'
    )
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.auth_session_active(uuid, uuid) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.auth_session_active(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_session_active(uuid, uuid) TO school_erp_app;
