-- CreateEnum
CREATE TYPE "teacher_assignment_type" AS ENUM ('class_teacher', 'subject_teacher');

-- AlterTable
ALTER TABLE "credentials" ADD COLUMN     "temp_password_issued_at" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "permissions" ADD COLUMN     "grantable" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "teacher_assignments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "subject_id" UUID,
    "type" "teacher_assignment_type" NOT NULL,
    "valid_from" DATE NOT NULL,
    "valid_to" DATE,
    "approval_request_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "ended_by" UUID,

    CONSTRAINT "teacher_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_permission_grants" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "reason" TEXT,
    "granted_by" UUID NOT NULL,
    "granted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ,
    "revoked_by" UUID,
    "revoke_reason" TEXT,

    CONSTRAINT "user_permission_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "teacher_assignments_school_id_staff_id_valid_to_idx" ON "teacher_assignments"("school_id", "staff_id", "valid_to");

-- CreateIndex
CREATE INDEX "teacher_assignments_school_id_section_id_valid_to_idx" ON "teacher_assignments"("school_id", "section_id", "valid_to");

-- CreateIndex
CREATE INDEX "user_permission_grants_school_id_user_id_revoked_at_idx" ON "user_permission_grants"("school_id", "user_id", "revoked_at");

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_academic_year_id_fkey" FOREIGN KEY ("school_id", "academic_year_id") REFERENCES "academic_years"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_staff_id_fkey" FOREIGN KEY ("school_id", "staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teacher_assignments" ADD CONSTRAINT "teacher_assignments_school_id_approval_request_id_fkey" FOREIGN KEY ("school_id", "approval_request_id") REFERENCES "approval_requests"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission_grants" ADD CONSTRAINT "user_permission_grants_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission_grants" ADD CONSTRAINT "user_permission_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permission_grants" ADD CONSTRAINT "user_permission_grants_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =================================================================================================
-- Hand-written: checks, partial uniques, triggers, RLS, permissions, backfill.
-- =================================================================================================

-- teacher_assignments ------------------------------------------------------------------------------
ALTER TABLE "teacher_assignments"
  ADD CONSTRAINT "teacher_assignments_subject_matches_type"
    CHECK ((type = 'class_teacher') = (subject_id IS NULL)),
  ADD CONSTRAINT "teacher_assignments_dates" CHECK (valid_to IS NULL OR valid_to >= valid_from),
  ADD CONSTRAINT "teacher_assignments_ended_by" CHECK ((valid_to IS NULL) = (ended_by IS NULL));

CREATE UNIQUE INDEX "teacher_assignments_one_class_teacher_per_section"
  ON "teacher_assignments" (school_id, section_id)
  WHERE type = 'class_teacher' AND valid_to IS NULL;
CREATE UNIQUE INDEX "teacher_assignments_one_class_per_teacher"
  ON "teacher_assignments" (school_id, staff_id)
  WHERE type = 'class_teacher' AND valid_to IS NULL;
CREATE UNIQUE INDEX "teacher_assignments_one_subject_teacher"
  ON "teacher_assignments" (school_id, section_id, subject_id)
  WHERE type = 'subject_teacher' AND valid_to IS NULL;

-- History is never overwritten: an open row may only be closed (valid_to, ended_by), once.
CREATE FUNCTION public.teacher_assignments_close_only() RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
  AS $$
  BEGIN
    IF OLD.valid_to IS NOT NULL
       OR NEW.valid_to IS NULL
       OR (to_jsonb(NEW) - 'valid_to' - 'ended_by') IS DISTINCT FROM (to_jsonb(OLD) - 'valid_to' - 'ended_by')
    THEN
      RAISE EXCEPTION 'teacher assignments can only be closed' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END
  $$;
CREATE TRIGGER teacher_assignments_close_only BEFORE UPDATE ON "teacher_assignments"
  FOR EACH ROW EXECUTE FUNCTION public.teacher_assignments_close_only();

ALTER TABLE "teacher_assignments" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "teacher_assignments"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "teacher_assignments" FROM school_erp_app;

-- Backfill: every active teacher who is class teacher of a section today gets an open row.
-- UUIDv7 built in SQL (48-bit millisecond time, version 7, variant 10, random bits).
INSERT INTO "teacher_assignments"
  (id, school_id, academic_year_id, staff_id, section_id, type, valid_from, created_by)
SELECT
  (lpad(to_hex((extract(epoch FROM clock_timestamp()) * 1000)::bigint), 12, '0')
    || '7' || substr(md5(random()::text), 1, 3)
    || to_hex(8 + floor(random() * 4)::int) || substr(md5(random()::text), 1, 3)
    || substr(md5(random()::text), 1, 12))::uuid,
  st.school_id, sec.academic_year_id, st.id, sec.id, 'class_teacher',
  least(st.created_at::date, current_date), st.created_by
FROM "staff" st
JOIN "sections" sec ON sec.school_id = st.school_id AND sec.id = st.class_teacher_section_id
WHERE st.status = 'active' AND st.staff_type = 'teaching';

-- user_permission_grants ---------------------------------------------------------------------------
CREATE UNIQUE INDEX "user_permission_grants_one_open"
  ON "user_permission_grants" (school_id, user_id, permission_id)
  WHERE revoked_at IS NULL;
ALTER TABLE "user_permission_grants"
  ADD CONSTRAINT "user_permission_grants_revoked"
    CHECK ((revoked_at IS NULL) = (revoked_by IS NULL));

-- Only grantable keys, only to active staff of the school; afterwards only a single revoke.
CREATE FUNCTION public.user_permission_grants_rules() RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
  AS $$
  BEGIN
    IF TG_OP = 'INSERT' THEN
      IF NEW.revoked_at IS NOT NULL THEN
        RAISE EXCEPTION 'a new grant is open' USING ERRCODE = 'check_violation';
      END IF;
      IF NOT EXISTS (SELECT 1 FROM public.permissions p WHERE p.id = NEW.permission_id AND p.grantable) THEN
        RAISE EXCEPTION 'permission is not grantable' USING ERRCODE = 'check_violation';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM public.staff s
        WHERE s.school_id = NEW.school_id AND s.user_id = NEW.user_id AND s.status = 'active'
      ) THEN
        RAISE EXCEPTION 'grants go to active staff only' USING ERRCODE = 'check_violation';
      END IF;
      RETURN NEW;
    END IF;
    IF OLD.revoked_at IS NOT NULL
       OR NEW.revoked_at IS NULL
       OR (to_jsonb(NEW) - 'revoked_at' - 'revoked_by' - 'revoke_reason')
          IS DISTINCT FROM (to_jsonb(OLD) - 'revoked_at' - 'revoked_by' - 'revoke_reason')
    THEN
      RAISE EXCEPTION 'grants can only be revoked' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END
  $$;
CREATE TRIGGER user_permission_grants_rules BEFORE INSERT OR UPDATE ON "user_permission_grants"
  FOR EACH ROW EXECUTE FUNCTION public.user_permission_grants_rules();

ALTER TABLE "user_permission_grants" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "user_permission_grants"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
-- A user may read their own grants (GET /v1/me lists them per school).
CREATE POLICY own_grants ON "user_permission_grants" FOR SELECT
  USING (user_id = public.current_app_user_id());
REVOKE TRUNCATE, DELETE ON "user_permission_grants" FROM school_erp_app;

-- credentials: when the current temporary password was issued --------------------------------------
-- Set whenever a temporary password is written (issue or reset), cleared when the user chooses
-- their own. Existing rows keep NULL: temporary passwords issued before this migration never expire.
CREATE FUNCTION public.credentials_temp_password() RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = pg_catalog, pg_temp
  AS $$
  BEGIN
    IF NOT NEW.must_change_password THEN
      NEW.temp_password_issued_at := NULL;
    ELSIF TG_OP = 'INSERT' OR NEW.password_hash IS DISTINCT FROM OLD.password_hash THEN
      NEW.temp_password_issued_at := now();
    END IF;
    RETURN NEW;
  END
  $$;
CREATE TRIGGER credentials_temp_password BEFORE INSERT OR UPDATE ON "credentials"
  FOR EACH ROW EXECUTE FUNCTION public.credentials_temp_password();

-- Permissions (keys must match apps/api/src/tenancy/permissions.ts) --------------------------------
INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a23634-5d00-7a10-8c21-3f5e0d9a1c01', 'permissions.grant', 'Give and take back extra permissions for individual staff members', false),
  ('01a23634-5d01-7b22-9d32-4a6f1e0b2c02', 'inventory.manage', 'Manage school inventory and assets', true);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  -- permissions.grant: Principal and Admin
  ('01a23634-5d02-7c33-8e43-5b701f1c3d03', 'principal',    '01a23634-5d00-7a10-8c21-3f5e0d9a1c01'),
  ('01a23634-5d03-7d44-9f54-6c8120fd4e04', 'school_admin', '01a23634-5d00-7a10-8c21-3f5e0d9a1c01'),
  -- inventory.manage: Admin by role; anyone else only through an explicit grant
  ('01a23634-5d04-7e55-8a65-7d9231ae5f05', 'school_admin', '01a23634-5d01-7b22-9d32-4a6f1e0b2c02');
