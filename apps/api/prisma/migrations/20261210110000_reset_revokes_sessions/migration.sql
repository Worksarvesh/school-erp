-- Security hardening M2 (2026-12-08): a password reset by the Principal or an Admin ends every
-- session of the account in the same transaction, so a stolen device or refresh token stops
-- working at once (with M1, its access token too).
--
-- The function's owner (school_erp_auth_lookup, NOLOGIN) may now mark sessions revoked: only the
-- two revoke columns, and only through this function (it is granted to nobody else).

GRANT UPDATE (revoked_at, revoked_reason) ON "sessions" TO school_erp_auth_lookup;
CREATE POLICY auth_lookup_revoke ON "sessions" FOR UPDATE TO school_erp_auth_lookup
  USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.school_reset_password(
  p_user_id uuid, p_password_hash text, p_actor uuid, p_permission text
)
  RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  DECLARE
    v_school uuid := public.current_school_id();
    v_code text;
    v_username text;
    v_rows integer;
  BEGIN
    IF v_school IS NULL OR NOT public.school_actor_has_permission(p_actor, p_permission) THEN
      RAISE EXCEPTION 'actor may not reset passwords' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF p_password_hash NOT LIKE '$argon2id$%' THEN
      RAISE EXCEPTION 'invalid password hash' USING ERRCODE = 'check_violation';
    END IF;
    SELECT s.code INTO v_code FROM public.schools s WHERE s.id = v_school;
    SELECT u.username INTO v_username FROM public.users u
      WHERE u.id = p_user_id AND u.username ~ ('^' || v_code || '(s|a|vp|ts|nts)[0-9]{4,}$');
    IF v_username IS NULL THEN
      RETURN NULL;
    END IF;
    -- The credentials policy also requires the account to be a member of this school.
    UPDATE public.credentials c
      SET password_hash = p_password_hash, must_change_password = true,
          password_changed_at = now(), updated_at = now()
      WHERE c.user_id = p_user_id;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows <> 1 THEN
      RETURN NULL;
    END IF;
    UPDATE public.sessions s
      SET revoked_at = now(), revoked_reason = 'password_reset'
      WHERE s.user_id = p_user_id AND s.revoked_at IS NULL;
    RETURN v_username;
  END
  $$;
