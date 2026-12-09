-- CreateEnum
CREATE TYPE "leave_type" AS ENUM ('casual', 'sick', 'earned', 'other');

-- CreateEnum
CREATE TYPE "leave_status" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "substitution_status" AS ENUM ('active', 'cancelled');

-- AlterTable
ALTER TABLE "attendance_registers" ADD COLUMN     "substitution_id" UUID;

-- CreateTable
CREATE TABLE "timetable_config" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "periods" SMALLINT NOT NULL,
    "period_minutes" SMALLINT NOT NULL,
    "starts_at" TEXT NOT NULL,
    "break_after" SMALLINT NOT NULL DEFAULT 0,
    "break_minutes" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "timetable_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timetable_slots" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "day" SMALLINT NOT NULL,
    "period_no" SMALLINT NOT NULL,
    "staff_id" UUID NOT NULL,
    "subject_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "timetable_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_requests" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "leave_type" "leave_type" NOT NULL,
    "from_date" DATE NOT NULL,
    "to_date" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "leave_status" NOT NULL DEFAULT 'pending',
    "decided_by" UUID,
    "decided_at" TIMESTAMPTZ,
    "reject_reason" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID NOT NULL,

    CONSTRAINT "leave_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "substitutions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "section_id" UUID NOT NULL,
    "period_no" SMALLINT NOT NULL,
    "subject_id" UUID,
    "absent_staff_id" UUID NOT NULL,
    "substitute_staff_id" UUID NOT NULL,
    "leave_request_id" UUID,
    "status" "substitution_status" NOT NULL DEFAULT 'active',
    "cancelled_by" UUID,
    "cancelled_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID NOT NULL,

    CONSTRAINT "substitutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "data" JSONB,
    "read_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "timetable_config_school_id_key" ON "timetable_config"("school_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_slots_school_id_section_id_day_period_no_key" ON "timetable_slots"("school_id", "section_id", "day", "period_no");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_slots_school_id_staff_id_day_period_no_key" ON "timetable_slots"("school_id", "staff_id", "day", "period_no");

-- CreateIndex
CREATE INDEX "leave_requests_school_id_status_from_date_idx" ON "leave_requests"("school_id", "status", "from_date");

-- CreateIndex
CREATE INDEX "leave_requests_school_id_staff_id_idx" ON "leave_requests"("school_id", "staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "leave_requests_school_id_id_key" ON "leave_requests"("school_id", "id");

-- CreateIndex
CREATE INDEX "substitutions_school_id_date_idx" ON "substitutions"("school_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "substitutions_active_slot" ON "substitutions"("school_id", "section_id", "date", "period_no") WHERE (status = 'active');

-- CreateIndex
CREATE UNIQUE INDEX "substitutions_active_teacher" ON "substitutions"("school_id", "substitute_staff_id", "date", "period_no") WHERE (status = 'active');

-- CreateIndex
CREATE INDEX "notifications_school_id_user_id_created_at_idx" ON "notifications"("school_id", "user_id", "created_at");

-- AddForeignKey
ALTER TABLE "timetable_config" ADD CONSTRAINT "timetable_config_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_school_id_staff_id_fkey" FOREIGN KEY ("school_id", "staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timetable_slots" ADD CONSTRAINT "timetable_slots_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_school_id_staff_id_fkey" FOREIGN KEY ("school_id", "staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "substitutions" ADD CONSTRAINT "substitutions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "substitutions" ADD CONSTRAINT "substitutions_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "substitutions" ADD CONSTRAINT "substitutions_school_id_absent_staff_id_fkey" FOREIGN KEY ("school_id", "absent_staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "substitutions" ADD CONSTRAINT "substitutions_school_id_substitute_staff_id_fkey" FOREIGN KEY ("school_id", "substitute_staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "substitutions" ADD CONSTRAINT "substitutions_school_id_leave_request_id_fkey" FOREIGN KEY ("school_id", "leave_request_id") REFERENCES "leave_requests"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules the API also checks.
ALTER TABLE "timetable_config" ADD CONSTRAINT timetable_config_values CHECK (periods BETWEEN 1 AND 15 AND period_minutes BETWEEN 10 AND 120 AND starts_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND break_after >= 0 AND break_after < periods AND break_minutes BETWEEN 0 AND 120);
ALTER TABLE "timetable_slots" ADD CONSTRAINT timetable_slots_day_period CHECK (day BETWEEN 0 AND 5 AND period_no BETWEEN 1 AND 15);
ALTER TABLE "leave_requests" ADD CONSTRAINT leave_requests_dates CHECK (to_date >= from_date AND to_date - from_date <= 60);
ALTER TABLE "leave_requests" ADD CONSTRAINT leave_requests_reason CHECK (length(btrim(reason)) BETWEEN 1 AND 500);
ALTER TABLE "leave_requests" ADD CONSTRAINT leave_requests_reject_reason CHECK (status <> 'rejected' OR length(btrim(coalesce(reject_reason, ''))) > 0);
ALTER TABLE "substitutions" ADD CONSTRAINT substitutions_period CHECK (period_no BETWEEN 1 AND 15 AND substitute_staff_id <> absent_staff_id);

-- Row level security: each school sees only its own rows.
ALTER TABLE "timetable_config" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "timetable_config"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "timetable_config" FROM school_erp_app;

ALTER TABLE "timetable_slots" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "timetable_slots"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE ON "timetable_slots" FROM school_erp_app;

ALTER TABLE "leave_requests" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "leave_requests"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "leave_requests" FROM school_erp_app;

ALTER TABLE "substitutions" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "substitutions"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "substitutions" FROM school_erp_app;

ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "notifications"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "notifications" FROM school_erp_app;

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a24bb0-7e00-7a10-8c21-3f5e0d9a2a00', 'timetable.read', 'See the school timetable', false),
  ('01a24bb0-7e01-7a10-8c21-3f5e0d9a2a01', 'timetable.manage', 'Edit period settings and the school timetable', false),
  ('01a24bb0-7e02-7a10-8c21-3f5e0d9a2a02', 'leave.apply', 'Apply for leave and see your own requests', false),
  ('01a24bb0-7e03-7a10-8c21-3f5e0d9a2a03', 'leave.decide', 'Approve or reject staff leave', false),
  ('01a24bb0-7e04-7a10-8c21-3f5e0d9a2a04', 'substitutions.manage', 'Assign, change and cancel substitute teachers', false),
  ('01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05', 'notifications.read', 'Read your in-app notifications', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a24bb1-7e00-7a10-8c21-3f5e0d9a2b00', 'principal', '01a24bb0-7e00-7a10-8c21-3f5e0d9a2a00'),
  ('01a24bb1-7e01-7a10-8c21-3f5e0d9a2b01', 'vice_principal', '01a24bb0-7e00-7a10-8c21-3f5e0d9a2a00'),
  ('01a24bb1-7e02-7a10-8c21-3f5e0d9a2b02', 'school_admin', '01a24bb0-7e00-7a10-8c21-3f5e0d9a2a00'),
  ('01a24bb1-7e03-7a10-8c21-3f5e0d9a2b03', 'teacher', '01a24bb0-7e00-7a10-8c21-3f5e0d9a2a00'),
  ('01a24bb1-7e04-7a10-8c21-3f5e0d9a2b04', 'principal', '01a24bb0-7e01-7a10-8c21-3f5e0d9a2a01'),
  ('01a24bb1-7e05-7a10-8c21-3f5e0d9a2b05', 'vice_principal', '01a24bb0-7e01-7a10-8c21-3f5e0d9a2a01'),
  ('01a24bb1-7e06-7a10-8c21-3f5e0d9a2b06', 'school_admin', '01a24bb0-7e01-7a10-8c21-3f5e0d9a2a01'),
  ('01a24bb1-7e07-7a10-8c21-3f5e0d9a2b07', 'vice_principal', '01a24bb0-7e02-7a10-8c21-3f5e0d9a2a02'),
  ('01a24bb1-7e08-7a10-8c21-3f5e0d9a2b08', 'school_admin', '01a24bb0-7e02-7a10-8c21-3f5e0d9a2a02'),
  ('01a24bb1-7e09-7a10-8c21-3f5e0d9a2b09', 'teacher', '01a24bb0-7e02-7a10-8c21-3f5e0d9a2a02'),
  ('01a24bb1-7e0a-7a10-8c21-3f5e0d9a2b0a', 'non_teaching_staff', '01a24bb0-7e02-7a10-8c21-3f5e0d9a2a02'),
  ('01a24bb1-7e0b-7a10-8c21-3f5e0d9a2b0b', 'principal', '01a24bb0-7e03-7a10-8c21-3f5e0d9a2a03'),
  ('01a24bb1-7e0c-7a10-8c21-3f5e0d9a2b0c', 'vice_principal', '01a24bb0-7e03-7a10-8c21-3f5e0d9a2a03'),
  ('01a24bb1-7e0d-7a10-8c21-3f5e0d9a2b0d', 'school_admin', '01a24bb0-7e03-7a10-8c21-3f5e0d9a2a03'),
  ('01a24bb1-7e0e-7a10-8c21-3f5e0d9a2b0e', 'principal', '01a24bb0-7e04-7a10-8c21-3f5e0d9a2a04'),
  ('01a24bb1-7e0f-7a10-8c21-3f5e0d9a2b0f', 'vice_principal', '01a24bb0-7e04-7a10-8c21-3f5e0d9a2a04'),
  ('01a24bb1-7e10-7a10-8c21-3f5e0d9a2b10', 'school_admin', '01a24bb0-7e04-7a10-8c21-3f5e0d9a2a04'),
  ('01a24bb1-7e11-7a10-8c21-3f5e0d9a2b11', 'principal', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05'),
  ('01a24bb1-7e12-7a10-8c21-3f5e0d9a2b12', 'vice_principal', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05'),
  ('01a24bb1-7e13-7a10-8c21-3f5e0d9a2b13', 'school_admin', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05'),
  ('01a24bb1-7e14-7a10-8c21-3f5e0d9a2b14', 'teacher', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05'),
  ('01a24bb1-7e15-7a10-8c21-3f5e0d9a2b15', 'non_teaching_staff', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05'),
  ('01a24bb1-7e16-7a10-8c21-3f5e0d9a2b16', 'student', '01a24bb0-7e05-7a10-8c21-3f5e0d9a2a05');
