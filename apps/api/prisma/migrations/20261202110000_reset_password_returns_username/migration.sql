-- school_reset_password() now returns the account's username (NULL when the account is not a
-- username account issued by, and a member of, the current school), so callers never read users.
-- The username match is exact: school code followed by a role code (sch1000 never matches sch10000…).

DROP FUNCTION public.school_reset_password(uuid, text, uuid, text);

CREATE FUNCTION public.school_reset_password(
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
    RETURN CASE WHEN v_rows = 1 THEN v_username END;
  END
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.school_reset_password(uuid, text, uuid, text) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.school_reset_password(uuid, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.school_reset_password(uuid, text, uuid, text) TO school_erp_app;
