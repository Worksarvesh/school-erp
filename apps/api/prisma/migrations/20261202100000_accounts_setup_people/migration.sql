-- CreateEnum
CREATE TYPE "username_kind" AS ENUM ('s', 'a', 'vp', 'ts', 'nts');

-- CreateEnum
CREATE TYPE "credential_issuance_kind" AS ENUM ('initial', 'reset');

-- CreateEnum
CREATE TYPE "academic_year_status" AS ENUM ('planned', 'active', 'closed');

-- CreateEnum
CREATE TYPE "record_status" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "staff_type" AS ENUM ('admin', 'vice_principal', 'teaching', 'non_teaching');

-- CreateEnum
CREATE TYPE "staff_status" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "student_status" AS ENUM ('admitted', 'active', 'inactive', 'transferred');

-- CreateEnum
CREATE TYPE "enrollment_status" AS ENUM ('active', 'completed', 'transferred', 'withdrawn');

-- CreateEnum
CREATE TYPE "gender" AS ENUM ('male', 'female', 'other');

-- CreateTable
CREATE TABLE "username_sequences" (
    "school_id" UUID NOT NULL,
    "kind" "username_kind" NOT NULL,
    "next_value" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "username_sequences_pkey" PRIMARY KEY ("school_id","kind")
);

-- CreateTable
CREATE TABLE "credential_issuances" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "credential_issuance_kind" NOT NULL,
    "issued_by" UUID NOT NULL,
    "issued_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT,

    CONSTRAINT "credential_issuances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_years" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "status" "academic_year_status" NOT NULL DEFAULT 'planned',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_timings" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "working_days" SMALLINT[],
    "day_start" TIME(0) NOT NULL,
    "day_end" TIME(0) NOT NULL,
    "period_minutes" SMALLINT NOT NULL,
    "period_count" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "school_timings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classes" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "grade" SMALLINT NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "status" "record_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sections" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" SMALLINT,
    "status" "record_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "record_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_subjects" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,

    CONSTRAINT "class_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_designations" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "status" "record_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "staff_designations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "staff_type" "staff_type" NOT NULL,
    "designation_id" UUID,
    "mobile" TEXT,
    "email" TEXT,
    "joining_date" DATE,
    "status" "staff_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "admission_number" TEXT NOT NULL,
    "date_of_birth" DATE,
    "gender" "gender",
    "status" "student_status" NOT NULL DEFAULT 'admitted',
    "guardian_name" TEXT,
    "guardian_phone" TEXT,
    "address" TEXT,
    "custom_fields" JSONB NOT NULL DEFAULT '{}',
    "admitted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_enrollments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "roll_number" SMALLINT,
    "status" "enrollment_status" NOT NULL DEFAULT 'active',
    "started_on" DATE NOT NULL,
    "ended_on" DATE,
    "end_reason" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "student_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "credential_issuances_school_id_issued_at_idx" ON "credential_issuances"("school_id", "issued_at");

-- CreateIndex
CREATE INDEX "credential_issuances_user_id_issued_at_idx" ON "credential_issuances"("user_id", "issued_at");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_school_id_id_key" ON "academic_years"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_school_id_name_key" ON "academic_years"("school_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_one_active" ON "academic_years"("school_id") WHERE (status = 'active');

-- CreateIndex
CREATE UNIQUE INDEX "school_timings_school_id_academic_year_id_key" ON "school_timings"("school_id", "academic_year_id");

-- CreateIndex
CREATE UNIQUE INDEX "classes_school_id_id_key" ON "classes"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "classes_school_id_name_key" ON "classes"("school_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "sections_school_id_id_key" ON "sections"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sections_school_id_academic_year_id_class_id_name_key" ON "sections"("school_id", "academic_year_id", "class_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_school_id_id_key" ON "subjects"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_school_id_code_key" ON "subjects"("school_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "class_subjects_school_id_class_id_subject_id_key" ON "class_subjects"("school_id", "class_id", "subject_id");

-- CreateIndex
CREATE INDEX "staff_designations_school_id_status_idx" ON "staff_designations"("school_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "staff_designations_school_id_id_key" ON "staff_designations"("school_id", "id");

-- CreateIndex
CREATE INDEX "staff_school_id_staff_type_status_idx" ON "staff"("school_id", "staff_type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "staff_school_id_id_key" ON "staff"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_school_id_user_id_key" ON "staff"("school_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_user_id_key" ON "students"("user_id");

-- CreateIndex
CREATE INDEX "students_school_id_full_name_idx" ON "students"("school_id", "full_name");

-- CreateIndex
CREATE UNIQUE INDEX "students_school_id_id_key" ON "students"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "students_school_id_admission_number_key" ON "students"("school_id", "admission_number");

-- CreateIndex
CREATE INDEX "student_enrollments_school_id_section_id_status_idx" ON "student_enrollments"("school_id", "section_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_school_id_student_id_academic_year_id_key" ON "student_enrollments"("school_id", "student_id", "academic_year_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_active_roll" ON "student_enrollments"("school_id", "section_id", "roll_number") WHERE (status = 'active');

-- AddForeignKey
ALTER TABLE "username_sequences" ADD CONSTRAINT "username_sequences_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credential_issuances" ADD CONSTRAINT "credential_issuances_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_years" ADD CONSTRAINT "academic_years_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_timings" ADD CONSTRAINT "school_timings_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_timings" ADD CONSTRAINT "school_timings_school_id_academic_year_id_fkey" FOREIGN KEY ("school_id", "academic_year_id") REFERENCES "academic_years"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_school_id_academic_year_id_fkey" FOREIGN KEY ("school_id", "academic_year_id") REFERENCES "academic_years"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_school_id_class_id_fkey" FOREIGN KEY ("school_id", "class_id") REFERENCES "classes"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_school_id_class_id_fkey" FOREIGN KEY ("school_id", "class_id") REFERENCES "classes"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_subjects" ADD CONSTRAINT "class_subjects_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_designations" ADD CONSTRAINT "staff_designations_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_school_id_designation_id_fkey" FOREIGN KEY ("school_id", "designation_id") REFERENCES "staff_designations"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_school_id_student_id_fkey" FOREIGN KEY ("school_id", "student_id") REFERENCES "students"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_school_id_academic_year_id_fkey" FOREIGN KEY ("school_id", "academic_year_id") REFERENCES "academic_years"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Hand-written: constraints, RLS, account issuing, username sign-in, permissions
-- ---------------------------------------------------------------------------

-- Usernames (decision 2026-12-02): school code + role code + 4-digit number, lower case in the
-- database, e.g. sch0001s0001, sch0001a0001, sch0001vp0001, sch0001ts0001, sch0001nts0001.
-- Replaces the unused sch0001e0001 format (no username was ever issued with it).
ALTER TABLE "users" DROP CONSTRAINT users_username_format;
ALTER TABLE "users"
  ADD CONSTRAINT users_username_format CHECK (username ~ '^sch[0-9]{4,}(s|a|vp|ts|nts)[0-9]{4,}$');

-- Row checks ----------------------------------------------------------------------------------------
ALTER TABLE "username_sequences" ADD CONSTRAINT username_sequences_next_positive CHECK (next_value >= 1);
ALTER TABLE "academic_years"
  ADD CONSTRAINT academic_years_dates CHECK (ends_on > starts_on),
  ADD CONSTRAINT academic_years_name CHECK (length(trim(name)) BETWEEN 1 AND 40);
ALTER TABLE "school_timings"
  ADD CONSTRAINT school_timings_days CHECK (
    cardinality(working_days) BETWEEN 1 AND 7 AND working_days <@ ARRAY[1,2,3,4,5,6,7]::smallint[]
  ),
  ADD CONSTRAINT school_timings_period CHECK (period_minutes BETWEEN 10 AND 120 AND period_count BETWEEN 1 AND 15),
  ADD CONSTRAINT school_timings_fit CHECK (day_start + make_interval(mins => period_minutes * period_count) <= day_end);
ALTER TABLE "classes"
  ADD CONSTRAINT classes_grade CHECK (grade BETWEEN 1 AND 12),
  ADD CONSTRAINT classes_name CHECK (length(trim(name)) BETWEEN 1 AND 40);
ALTER TABLE "sections"
  ADD CONSTRAINT sections_name CHECK (length(trim(name)) BETWEEN 1 AND 20),
  ADD CONSTRAINT sections_capacity CHECK (capacity IS NULL OR capacity BETWEEN 1 AND 200);
ALTER TABLE "subjects"
  ADD CONSTRAINT subjects_name CHECK (length(trim(name)) BETWEEN 1 AND 80),
  ADD CONSTRAINT subjects_code CHECK (code ~ '^[A-Z0-9-]{1,12}$');
ALTER TABLE "staff_designations" ADD CONSTRAINT staff_designations_name CHECK (length(trim(name)) BETWEEN 1 AND 60);
CREATE UNIQUE INDEX staff_designations_school_name_key ON "staff_designations" (school_id, lower(name));
ALTER TABLE "staff"
  ADD CONSTRAINT staff_name CHECK (length(trim(full_name)) BETWEEN 1 AND 120),
  ADD CONSTRAINT staff_designation_only_non_teaching CHECK ((staff_type = 'non_teaching') = (designation_id IS NOT NULL)),
  ADD CONSTRAINT staff_mobile CHECK (mobile ~ '^\+[1-9][0-9]{6,14}$'),
  ADD CONSTRAINT staff_email CHECK (email = lower(email) AND email LIKE '%_@_%');
ALTER TABLE "students"
  ADD CONSTRAINT students_name CHECK (length(trim(full_name)) BETWEEN 1 AND 120),
  ADD CONSTRAINT students_admission_number CHECK (length(trim(admission_number)) BETWEEN 1 AND 30),
  ADD CONSTRAINT students_guardian_phone CHECK (guardian_phone ~ '^\+[1-9][0-9]{6,14}$');
ALTER TABLE "student_enrollments"
  ADD CONSTRAINT student_enrollments_roll CHECK (roll_number IS NULL OR roll_number BETWEEN 1 AND 999),
  ADD CONSTRAINT student_enrollments_end CHECK ((status = 'active') = (ended_on IS NULL));

-- RLS: every new table is visible and writable only inside its own school's context -------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['username_sequences', 'credential_issuances', 'academic_years', 'school_timings',
    'classes', 'sections', 'subjects', 'class_subjects', 'staff_designations', 'staff', 'students',
    'student_enrollments']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY school_isolation ON public.%I USING (school_id = public.current_school_id()) '
      'WITH CHECK (school_id = public.current_school_id())', t);
    EXECUTE format('REVOKE TRUNCATE ON public.%I FROM school_erp_app', t);
  END LOOP;
END $$;

-- History is never deleted by the app; class_subjects is a plain link and may be removed.
REVOKE DELETE ON "username_sequences", "credential_issuances", "academic_years", "school_timings", "classes",
  "sections", "subjects", "staff_designations", "staff", "students", "student_enrollments" FROM school_erp_app;
-- Username numbers come only from school_issue_account(); issuance history is append-only.
REVOKE INSERT, UPDATE ON "username_sequences" FROM school_erp_app;
REVOKE UPDATE ON "credential_issuances" FROM school_erp_app;

-- A user may read their own staff and student records (profile screens) from a user context.
CREATE POLICY own_record ON "staff" FOR SELECT USING (user_id = public.current_app_user_id());
CREATE POLICY own_record ON "students" FOR SELECT USING (user_id = public.current_app_user_id());

-- School-issued accounts ----------------------------------------------------------------------------
-- users and credentials are never writable from a school context (identity hardening migration).
-- The one narrow exception: school_issue_account() and school_reset_password(), SECURITY DEFINER
-- functions owned by school_erp_auth_lookup (NOLOGIN, not a table owner, so RLS applies to it).
-- Each runs inside the caller's school context and re-checks in the database that the acting user
-- is an active member of that school holding the given permission. They only ever:
--   - create a username-only user (no phone, no email) with a must-change temporary password hash
--   - replace the password hash of a username account issued by, and a member of, the same school
-- The plain password never reaches the database; the API hashes it (argon2id) and shows it once.
GRANT USAGE ON TYPE public.username_kind, public.role, public.membership_status TO school_erp_auth_lookup;
GRANT SELECT (user_id, school_id, role, status) ON "school_memberships" TO school_erp_auth_lookup;
GRANT SELECT ON "permissions", "role_permissions" TO school_erp_auth_lookup;
GRANT SELECT, INSERT, UPDATE ON "username_sequences" TO school_erp_auth_lookup;
GRANT SELECT (username) ON "users" TO school_erp_auth_lookup;
GRANT INSERT (id, full_name, username, status, created_at, updated_at) ON "users" TO school_erp_auth_lookup;
GRANT SELECT (user_id) ON "credentials" TO school_erp_auth_lookup;
GRANT INSERT (user_id, password_hash, must_change_password, password_changed_at, created_at, updated_at)
  ON "credentials" TO school_erp_auth_lookup;
GRANT UPDATE (password_hash, must_change_password, password_changed_at, updated_at)
  ON "credentials" TO school_erp_auth_lookup;

CREATE POLICY school_issue ON "users" FOR INSERT TO school_erp_auth_lookup
  WITH CHECK (username IS NOT NULL AND phone IS NULL AND email IS NULL AND public.current_school_id() IS NOT NULL);
CREATE POLICY school_issue ON "credentials" FOR INSERT TO school_erp_auth_lookup
  WITH CHECK (must_change_password AND public.current_school_id() IS NOT NULL);
-- Reset: only accounts that are members of the current school.
CREATE POLICY school_reset_read ON "credentials" FOR SELECT TO school_erp_auth_lookup
  USING (EXISTS (
    SELECT 1 FROM public.school_memberships m
    WHERE m.user_id = credentials.user_id AND m.school_id = public.current_school_id()
  ));
CREATE POLICY school_reset ON "credentials" FOR UPDATE TO school_erp_auth_lookup
  USING (EXISTS (
    SELECT 1 FROM public.school_memberships m
    WHERE m.user_id = credentials.user_id AND m.school_id = public.current_school_id()
  ))
  WITH CHECK (must_change_password);

-- Does p_actor hold p_permission in the current school? (Same rule as the API guard.)
CREATE FUNCTION public.school_actor_has_permission(p_actor uuid, p_permission text)
  RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT EXISTS (
      SELECT 1
      FROM public.school_memberships m
      JOIN public.role_permissions rp ON rp.role = m.role
      JOIN public.permissions p ON p.id = rp.permission_id
      WHERE m.school_id = public.current_school_id()
        AND m.user_id = p_actor
        AND m.status = 'active'
        AND p.key = p_permission
    )
  $$;

-- Creates a username account for the current school. Returns the new username.
CREATE FUNCTION public.school_issue_account(
  p_user_id uuid, p_kind public.username_kind, p_full_name text, p_password_hash text,
  p_actor uuid, p_permission text
)
  RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  DECLARE
    v_school uuid := public.current_school_id();
    v_code text;
    v_n integer;
    v_username text;
  BEGIN
    IF v_school IS NULL THEN
      RAISE EXCEPTION 'no school context' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NOT public.school_actor_has_permission(p_actor, p_permission) THEN
      RAISE EXCEPTION 'actor may not issue accounts' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF length(btrim(coalesce(p_full_name, ''))) = 0 OR p_password_hash NOT LIKE '$argon2id$%' THEN
      RAISE EXCEPTION 'invalid account data' USING ERRCODE = 'check_violation';
    END IF;

    SELECT s.code INTO v_code FROM public.schools s WHERE s.id = v_school;
    IF v_code IS NULL THEN
      RAISE EXCEPTION 'unknown school' USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- Row-locking upsert: concurrent calls for the same school and kind queue here.
    INSERT INTO public.username_sequences AS q (school_id, kind, next_value, updated_at)
      VALUES (v_school, p_kind, 2, now())
      ON CONFLICT (school_id, kind)
      DO UPDATE SET next_value = q.next_value + 1, updated_at = now()
      RETURNING q.next_value - 1 INTO v_n;

    v_username := v_code || p_kind::text || lpad(v_n::text, 4, '0');

    INSERT INTO public.users (id, full_name, username, status, created_at, updated_at)
      VALUES (p_user_id, btrim(p_full_name), v_username, 'active', now(), now());
    INSERT INTO public.credentials (user_id, password_hash, must_change_password, password_changed_at,
        created_at, updated_at)
      VALUES (p_user_id, p_password_hash, true, now(), now(), now());
    RETURN v_username;
  END
  $$;

-- Replaces the password of a username account in the current school with a new temporary one.
-- Returns false when the account is not a username account issued by and a member of this school.
CREATE FUNCTION public.school_reset_password(
  p_user_id uuid, p_password_hash text, p_actor uuid, p_permission text
)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
  DECLARE
    v_school uuid := public.current_school_id();
    v_code text;
    v_rows integer;
  BEGIN
    IF v_school IS NULL OR NOT public.school_actor_has_permission(p_actor, p_permission) THEN
      RAISE EXCEPTION 'actor may not reset passwords' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF p_password_hash NOT LIKE '$argon2id$%' THEN
      RAISE EXCEPTION 'invalid password hash' USING ERRCODE = 'check_violation';
    END IF;
    SELECT s.code INTO v_code FROM public.schools s WHERE s.id = v_school;
    IF NOT EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = p_user_id AND u.username LIKE v_code || '%'
    ) THEN
      RETURN false;
    END IF;
    UPDATE public.credentials c
      SET password_hash = p_password_hash, must_change_password = true,
          password_changed_at = now(), updated_at = now()
      WHERE c.user_id = p_user_id;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    RETURN v_rows = 1;
  END
  $$;

-- users rows for the reset check: auth_lookup already reads users through its auth_lookup policy.

-- Username sign-in: the login lookup also matches the (lower-case) username.
CREATE OR REPLACE FUNCTION public.auth_find_login_user(p_identifier text)
  RETURNS TABLE (user_id uuid, status public.user_status)
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$
    SELECT u.id, u.status
    FROM public.users u
    WHERE u.phone = p_identifier OR u.email = p_identifier OR u.username = p_identifier
  $$;

GRANT CREATE ON SCHEMA public TO school_erp_auth_lookup;
ALTER FUNCTION public.school_actor_has_permission(uuid, text) OWNER TO school_erp_auth_lookup;
ALTER FUNCTION public.school_issue_account(uuid, public.username_kind, text, text, uuid, text) OWNER TO school_erp_auth_lookup;
ALTER FUNCTION public.school_reset_password(uuid, text, uuid, text) OWNER TO school_erp_auth_lookup;
REVOKE CREATE ON SCHEMA public FROM school_erp_auth_lookup;
REVOKE ALL ON FUNCTION public.school_actor_has_permission(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.school_issue_account(uuid, public.username_kind, text, text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.school_reset_password(uuid, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.school_issue_account(uuid, public.username_kind, text, text, uuid, text) TO school_erp_app;
GRANT EXECUTE ON FUNCTION public.school_reset_password(uuid, text, uuid, text) TO school_erp_app;

-- Permissions (reference data; keys must match apps/api/src/tenancy/permissions.ts) ---------------
INSERT INTO "permissions" ("id", "key", "description") VALUES
  ('01a23632-5d00-7d39-b3cc-5fa10c73c9bc', 'academics.read', 'View academic years, timings, classes, sections and subjects'),
  ('01a23632-5d01-79b2-8f0e-f572c90ddfe3', 'academics.manage', 'Set up academic years, timings, classes, sections and subjects'),
  ('01a23632-5d02-73aa-a60b-cfad4e0b0aa7', 'staff.read', 'View staff records'),
  ('01a23632-5d03-7ae9-8a77-f8150e0b578b', 'staff.manage', 'Add and edit teaching and non-teaching staff and designations'),
  ('01a23632-5d04-7e9f-8f8b-f7f0ce012a24', 'staff.leadership.manage', 'Add and edit Admin and Vice Principal accounts'),
  ('01a23632-5d05-73f2-9487-57829ac0baee', 'students.read', 'View student records'),
  ('01a23632-5d06-76bc-a0f9-63d201117a9b', 'students.manage', 'Admit and edit students'),
  ('01a23632-5d07-79f2-8f71-bdbe9df93246', 'credentials.reset', 'Issue a new temporary password to a school account');

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  -- academics.read: every staff member
  ('01a23632-5d08-7814-a52b-7cf0119d67c1', 'principal',          '01a23632-5d00-7d39-b3cc-5fa10c73c9bc'),
  ('01a23632-5d09-7ea1-b396-5e9b2eac907d', 'school_admin',       '01a23632-5d00-7d39-b3cc-5fa10c73c9bc'),
  ('01a23632-5d0a-7917-9a61-b9e22822fed0', 'vice_principal',     '01a23632-5d00-7d39-b3cc-5fa10c73c9bc'),
  ('01a23632-5d0b-7bb7-8372-189ebe9e5df3', 'teacher',            '01a23632-5d00-7d39-b3cc-5fa10c73c9bc'),
  ('01a23632-5d0c-77bc-9018-71a24b26e5ee', 'non_teaching_staff', '01a23632-5d00-7d39-b3cc-5fa10c73c9bc'),
  -- academics.manage: Principal, Admin
  ('01a23632-5d0d-7448-8461-134ccce0544c', 'principal',          '01a23632-5d01-79b2-8f0e-f572c90ddfe3'),
  ('01a23632-5d0e-786f-94be-558d73cec053', 'school_admin',       '01a23632-5d01-79b2-8f0e-f572c90ddfe3'),
  -- staff.read: leadership and Admin
  ('01a23632-5d0f-756d-9de4-1dcaa3b9700d', 'principal',          '01a23632-5d02-73aa-a60b-cfad4e0b0aa7'),
  ('01a23632-5d10-7501-8844-94cab2268a4c', 'school_admin',       '01a23632-5d02-73aa-a60b-cfad4e0b0aa7'),
  ('01a23632-5d11-7302-bcd8-1f2e805d1823', 'vice_principal',     '01a23632-5d02-73aa-a60b-cfad4e0b0aa7'),
  -- staff.manage: Principal, Admin
  ('01a23632-5d12-751c-aeb6-b7555dc00170', 'principal',          '01a23632-5d03-7ae9-8a77-f8150e0b578b'),
  ('01a23632-5d13-76bf-98eb-3ae625693808', 'school_admin',       '01a23632-5d03-7ae9-8a77-f8150e0b578b'),
  -- staff.leadership.manage: Principal only
  ('01a23632-5d14-7ebb-a530-8b638c3bc321', 'principal',          '01a23632-5d04-7e9f-8f8b-f7f0ce012a24'),
  -- students.read: leadership, Admin, teachers
  ('01a23632-5d15-78e2-aa7a-f8c40df66c3b', 'principal',          '01a23632-5d05-73f2-9487-57829ac0baee'),
  ('01a23632-5d16-7d39-a5e8-e3845cc87651', 'school_admin',       '01a23632-5d05-73f2-9487-57829ac0baee'),
  ('01a23632-5d17-74eb-8828-2e951d6dd4fe', 'vice_principal',     '01a23632-5d05-73f2-9487-57829ac0baee'),
  ('01a23632-5d18-7277-9ad3-802ef0b978c0', 'teacher',            '01a23632-5d05-73f2-9487-57829ac0baee'),
  -- students.manage: Principal, Admin
  ('01a23632-5d19-70bf-81b6-8a729ad4a90c', 'principal',          '01a23632-5d06-76bc-a0f9-63d201117a9b'),
  ('01a23632-5d1a-7712-a799-e8c75f2cacf5', 'school_admin',       '01a23632-5d06-76bc-a0f9-63d201117a9b'),
  -- credentials.reset: Principal, Admin
  ('01a23632-5d1b-7669-8aef-354aa7c031fc', 'principal',          '01a23632-5d07-79f2-8f71-bdbe9df93246'),
  ('01a23632-5d1c-7bce-9a54-81a92f9294a9', 'school_admin',       '01a23632-5d07-79f2-8f71-bdbe9df93246');
