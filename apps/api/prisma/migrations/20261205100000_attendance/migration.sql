-- CreateEnum
CREATE TYPE "attendance_kind" AS ENUM ('daily', 'period');

-- CreateEnum
CREATE TYPE "attendance_source" AS ENUM ('manual', 'copied_from_daily');

-- CreateEnum
CREATE TYPE "attendance_status" AS ENUM ('present', 'absent');

-- CreateTable
CREATE TABLE "attendance_registers" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "kind" "attendance_kind" NOT NULL,
    "period_no" SMALLINT,
    "subject_id" UUID,
    "source" "attendance_source" NOT NULL DEFAULT 'manual',
    "copied_from_id" UUID,
    "taken_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "attendance_registers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_marks" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "register_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "status" "attendance_status" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "attendance_marks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "attendance_registers_school_id_section_id_date_idx" ON "attendance_registers"("school_id", "section_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_registers_school_id_id_key" ON "attendance_registers"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_registers_daily" ON "attendance_registers"("school_id", "section_id", "date") WHERE (kind = 'daily');

-- CreateIndex
CREATE UNIQUE INDEX "attendance_registers_period" ON "attendance_registers"("school_id", "section_id", "date", "period_no") WHERE (kind = 'period');

-- CreateIndex
CREATE INDEX "attendance_marks_school_id_student_id_idx" ON "attendance_marks"("school_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_marks_school_id_register_id_student_id_key" ON "attendance_marks"("school_id", "register_id", "student_id");

-- AddForeignKey
ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_school_id_copied_from_id_fkey" FOREIGN KEY ("school_id", "copied_from_id") REFERENCES "attendance_registers"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_marks" ADD CONSTRAINT "attendance_marks_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_marks" ADD CONSTRAINT "attendance_marks_school_id_register_id_fkey" FOREIGN KEY ("school_id", "register_id") REFERENCES "attendance_registers"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_marks" ADD CONSTRAINT "attendance_marks_school_id_student_id_fkey" FOREIGN KEY ("school_id", "student_id") REFERENCES "students"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------------------------
-- Hand-written: kind rules, row-level security, grants, permissions.

ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_kind_columns" CHECK (
  (kind = 'daily' AND period_no IS NULL AND subject_id IS NULL AND source = 'manual'
     AND copied_from_id IS NULL)
  OR (kind = 'period' AND period_no BETWEEN 1 AND 15 AND subject_id IS NOT NULL)
);

ALTER TABLE "attendance_registers" ADD CONSTRAINT "attendance_registers_copy_source" CHECK (
  (source = 'copied_from_daily') = (copied_from_id IS NOT NULL)
);

ALTER TABLE "attendance_registers" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "attendance_registers"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "attendance_registers" FROM school_erp_app;

ALTER TABLE "attendance_marks" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "attendance_marks"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "attendance_marks" FROM school_erp_app;

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a23636-5d00-7a10-8c21-3f5e0d9a1d01', 'attendance.read', 'See attendance registers', false),
  ('01a23636-5d01-7b22-9d32-4a6f1e0b2d02', 'attendance.mark', 'Take attendance for own sections, same day', false),
  ('01a23636-5d02-7c33-8e43-5b701f1c3d03', 'attendance.manage', 'Correct any attendance register at any time', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a23636-5d03-7d44-9f54-6c8120fd4d04', 'principal',      '01a23636-5d00-7a10-8c21-3f5e0d9a1d01'),
  ('01a23636-5d04-7e55-8a65-7d9231ae5d05', 'vice_principal', '01a23636-5d00-7a10-8c21-3f5e0d9a1d01'),
  ('01a23636-5d05-7f66-9b76-8ea342bf6d06', 'school_admin',   '01a23636-5d00-7a10-8c21-3f5e0d9a1d01'),
  ('01a23636-5d06-7a77-8c87-9fb453c07d07', 'teacher',        '01a23636-5d00-7a10-8c21-3f5e0d9a1d01'),
  ('01a23636-5d07-7b88-9d98-a0c564d18d08', 'teacher',        '01a23636-5d01-7b22-9d32-4a6f1e0b2d02'),
  ('01a23636-5d08-7c99-8ea9-b1d675e29d09', 'school_admin',   '01a23636-5d01-7b22-9d32-4a6f1e0b2d02'),
  ('01a23636-5d09-7daa-9fba-c2e786f3ad0a', 'school_admin',   '01a23636-5d02-7c33-8e43-5b701f1c3d03');
