-- CreateEnum
CREATE TYPE "mark_sheet_status" AS ENUM ('draft', 'submitted');

-- CreateTable
CREATE TABLE "exams" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "max_marks" INTEGER NOT NULL,
    "pass_marks" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mark_sheets" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "status" "mark_sheet_status" NOT NULL DEFAULT 'draft',
    "submitted_by" UUID,
    "submitted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "mark_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mark_entries" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "sheet_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "marks" INTEGER,
    "absent" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "mark_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exams_school_id_id_key" ON "exams"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "exams_school_id_academic_year_id_name_key" ON "exams"("school_id", "academic_year_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "mark_sheets_school_id_id_key" ON "mark_sheets"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "mark_sheets_school_id_exam_id_section_id_subject_id_key" ON "mark_sheets"("school_id", "exam_id", "section_id", "subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "mark_entries_school_id_sheet_id_student_id_key" ON "mark_entries"("school_id", "sheet_id", "student_id");

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mark_sheets" ADD CONSTRAINT "mark_sheets_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mark_sheets" ADD CONSTRAINT "mark_sheets_school_id_exam_id_fkey" FOREIGN KEY ("school_id", "exam_id") REFERENCES "exams"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mark_entries" ADD CONSTRAINT "mark_entries_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mark_entries" ADD CONSTRAINT "mark_entries_school_id_sheet_id_fkey" FOREIGN KEY ("school_id", "sheet_id") REFERENCES "mark_sheets"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "exams" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "exams"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "exams" FROM school_erp_app;

ALTER TABLE "mark_sheets" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "mark_sheets"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "mark_sheets" FROM school_erp_app;

ALTER TABLE "mark_entries" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "mark_entries"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "mark_entries" FROM school_erp_app;

ALTER TABLE "exams" ADD CONSTRAINT exams_marks_range
  CHECK (max_marks BETWEEN 1 AND 1000 AND pass_marks BETWEEN 0 AND max_marks);

ALTER TABLE "mark_entries" ADD CONSTRAINT mark_entries_value
  CHECK ((marks IS NULL OR marks >= 0) AND NOT (absent AND marks IS NOT NULL));

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a25000-7e00-7a10-8c21-3f5e0d9a2c00', 'exams.manage', 'Create exams with their maximum and passing marks', false),
  ('01a25000-7e01-7a10-8c21-3f5e0d9a2c01', 'marks.read', 'See exam marks', false),
  ('01a25000-7e02-7a10-8c21-3f5e0d9a2c02', 'marks.enter', 'Enter marks for the classes and subjects you teach', false),
  ('01a25000-7e03-7a10-8c21-3f5e0d9a2c03', 'marks.correct', 'Correct submitted marks', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a25001-7e00-7a10-8c21-3f5e0d9a2d00', 'principal', '01a25000-7e00-7a10-8c21-3f5e0d9a2c00'),
  ('01a25001-7e01-7a10-8c21-3f5e0d9a2d01', 'principal', '01a25000-7e01-7a10-8c21-3f5e0d9a2c01'),
  ('01a25001-7e02-7a10-8c21-3f5e0d9a2d02', 'vice_principal', '01a25000-7e00-7a10-8c21-3f5e0d9a2c00'),
  ('01a25001-7e03-7a10-8c21-3f5e0d9a2d03', 'vice_principal', '01a25000-7e01-7a10-8c21-3f5e0d9a2c01'),
  ('01a25001-7e04-7a10-8c21-3f5e0d9a2d04', 'school_admin', '01a25000-7e00-7a10-8c21-3f5e0d9a2c00'),
  ('01a25001-7e05-7a10-8c21-3f5e0d9a2d05', 'school_admin', '01a25000-7e01-7a10-8c21-3f5e0d9a2c01'),
  ('01a25001-7e06-7a10-8c21-3f5e0d9a2d06', 'school_admin', '01a25000-7e03-7a10-8c21-3f5e0d9a2c03'),
  ('01a25001-7e07-7a10-8c21-3f5e0d9a2d07', 'teacher', '01a25000-7e01-7a10-8c21-3f5e0d9a2c01'),
  ('01a25001-7e08-7a10-8c21-3f5e0d9a2d08', 'teacher', '01a25000-7e02-7a10-8c21-3f5e0d9a2c02');
