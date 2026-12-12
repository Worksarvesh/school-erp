-- Account deletion (Play Store, docs/play-store/AUDIT.md finding 8, decided 2026-12-12).
-- A user asks in the app (POST /v1/me/deletion-request) or anyone asks on the public web form
-- (POST /v1/account-deletion-requests, no account lookup). A Super Admin closes each request from
-- the platform path; for an account, public.platform_erase_account() erases its sign-in identity.
-- Additive only: a new table, grants, policies and one function.

-- CreateTable
CREATE TABLE "account_deletion_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "source" TEXT NOT NULL,
    "contact" TEXT,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "completed_by" UUID,

    CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "account_deletion_requests_source_check" CHECK ("source" IN ('app', 'web')),
    CONSTRAINT "account_deletion_requests_status_check" CHECK ("status" IN ('pending', 'completed', 'closed')),
    CONSTRAINT "account_deletion_requests_who_check" CHECK (
      ("source" = 'app' AND "user_id" IS NOT NULL)
      OR ("source" = 'web' AND "user_id" IS NULL AND ("contact" IS NOT NULL OR "status" <> 'pending'))
    ),
    CONSTRAINT "account_deletion_requests_contact_length" CHECK (char_length("contact") <= 254),
    CONSTRAINT "account_deletion_requests_note_length" CHECK (char_length("note") <= 500)
);

-- CreateIndex
CREATE INDEX "account_deletion_requests_user_id_idx" ON "account_deletion_requests"("user_id");

-- CreateIndex
CREATE INDEX "account_deletion_requests_status_created_at_idx" ON "account_deletion_requests"("status", "created_at");

-- AddForeignKey
ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS: a user sees and files only their own requests; the web form inserts only without a user
-- context; Super Admins read and close them. Never deleted by the app role.
ALTER TABLE "account_deletion_requests" ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_read ON "account_deletion_requests" FOR SELECT
  USING (user_id = current_app_user_id());
CREATE POLICY own_request ON "account_deletion_requests" FOR INSERT
  WITH CHECK (source = 'app' AND status = 'pending' AND user_id = current_app_user_id());
CREATE POLICY web_request ON "account_deletion_requests" FOR INSERT
  WITH CHECK (source = 'web' AND status = 'pending' AND user_id IS NULL
    AND current_app_user_id() IS NULL);
CREATE POLICY super_admin ON "account_deletion_requests"
  USING (current_platform_role() = 'super_admin')
  WITH CHECK (current_platform_role() = 'super_admin');
REVOKE ALL ON "account_deletion_requests" FROM school_erp_app;
GRANT SELECT, INSERT, UPDATE ON "account_deletion_requests" TO school_erp_app;

-- Erasure runs as the function owner (school_erp_auth_lookup, NOLOGIN), only inside a Super Admin
-- platform context. It may now: clear the identity columns of users, delete credentials, clear a
-- session's device name, and delete OTP challenges for the erased phone.
GRANT UPDATE (full_name, username, phone, phone_verified_at, email, status, updated_at)
  ON "users" TO school_erp_auth_lookup;
CREATE POLICY platform_erase ON "users" FOR UPDATE TO school_erp_auth_lookup
  USING (current_platform_role() = 'super_admin')
  WITH CHECK (current_platform_role() = 'super_admin');
GRANT DELETE ON "credentials" TO school_erp_auth_lookup;
CREATE POLICY platform_erase ON "credentials" FOR ALL TO school_erp_auth_lookup
  USING (current_platform_role() = 'super_admin')
  WITH CHECK (current_platform_role() = 'super_admin');
GRANT UPDATE (device_name) ON "sessions" TO school_erp_auth_lookup;
GRANT DELETE ON "otp_challenges" TO school_erp_auth_lookup;

-- Erases one account's sign-in identity: every session ends (device names cleared), the password
-- goes, phone, email and username are cleared, the name becomes "Deleted user", the account is
-- disabled, and OTP challenges for its phone are deleted. School records (student or staff file,
-- attendance, marks) are the school's and are not touched. Returns false if no such user.
CREATE FUNCTION public.platform_erase_account(p_user_id uuid)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  DECLARE
    v_phone text;
    v_found boolean;
  BEGIN
    IF public.current_platform_role() IS DISTINCT FROM 'super_admin' THEN
      RAISE EXCEPTION 'only a Super Admin may erase an account' USING ERRCODE = 'insufficient_privilege';
    END IF;
    SELECT u.phone, true INTO v_phone, v_found FROM public.users u WHERE u.id = p_user_id;
    IF v_found IS NULL THEN
      RETURN false;
    END IF;
    UPDATE public.sessions s
      SET revoked_at = now(), revoked_reason = 'account_deleted'
      WHERE s.user_id = p_user_id AND s.revoked_at IS NULL;
    UPDATE public.sessions s SET device_name = NULL WHERE s.user_id = p_user_id;
    DELETE FROM public.credentials c WHERE c.user_id = p_user_id;
    UPDATE public.users u
      SET full_name = 'Deleted user', username = NULL, phone = NULL, phone_verified_at = NULL,
          email = NULL, status = 'disabled', updated_at = now()
      WHERE u.id = p_user_id;
    IF v_phone IS NOT NULL THEN
      DELETE FROM public.otp_challenges o WHERE o.phone = v_phone;
    END IF;
    RETURN true;
  END
  $$;

-- A new function owner needs CREATE on the schema; grant it only for the hand-over.
GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.platform_erase_account(uuid) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.platform_erase_account(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.platform_erase_account(uuid) TO school_erp_app;
