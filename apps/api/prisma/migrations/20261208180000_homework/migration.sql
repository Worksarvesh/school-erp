-- CreateTable
CREATE TABLE "homework" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "due_date" DATE NOT NULL,
    "max_marks" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID NOT NULL,

    CONSTRAINT "homework_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "homework_records" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "homework_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "marks" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "homework_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "homework_school_id_section_id_due_date_idx" ON "homework"("school_id", "section_id", "due_date");

-- CreateIndex
CREATE UNIQUE INDEX "homework_school_id_id_key" ON "homework"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "homework_records_school_id_homework_id_student_id_key" ON "homework_records"("school_id", "homework_id", "student_id");

-- AddForeignKey
ALTER TABLE "homework" ADD CONSTRAINT "homework_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "homework_records" ADD CONSTRAINT "homework_records_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "homework_records" ADD CONSTRAINT "homework_records_school_id_homework_id_fkey" FOREIGN KEY ("school_id", "homework_id") REFERENCES "homework"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "homework" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "homework"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "homework" FROM school_erp_app;

ALTER TABLE "homework_records" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "homework_records"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "homework_records" FROM school_erp_app;

ALTER TABLE "homework" ADD CONSTRAINT homework_max_marks CHECK (max_marks IS NULL OR max_marks BETWEEN 1 AND 1000);

ALTER TABLE "homework_records" ADD CONSTRAINT homework_records_marks CHECK (marks IS NULL OR marks >= 0);

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a25100-7e00-7a10-8c21-3f5e0d9a2e00', 'homework.read', 'See assignments of classes', false),
  ('01a25100-7e01-7a10-8c21-3f5e0d9a2e01', 'homework.manage', 'Give assignments to your classes and record completion', false),
  ('01a25100-7e02-7a10-8c21-3f5e0d9a2e02', 'homework.own', 'See your own assignments', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a25101-7e00-7a10-8c21-3f5e0d9a2f00', 'principal', '01a25100-7e00-7a10-8c21-3f5e0d9a2e00'),
  ('01a25101-7e01-7a10-8c21-3f5e0d9a2f01', 'vice_principal', '01a25100-7e00-7a10-8c21-3f5e0d9a2e00'),
  ('01a25101-7e02-7a10-8c21-3f5e0d9a2f02', 'school_admin', '01a25100-7e00-7a10-8c21-3f5e0d9a2e00'),
  ('01a25101-7e03-7a10-8c21-3f5e0d9a2f03', 'teacher', '01a25100-7e00-7a10-8c21-3f5e0d9a2e00'),
  ('01a25101-7e04-7a10-8c21-3f5e0d9a2f04', 'teacher', '01a25100-7e01-7a10-8c21-3f5e0d9a2e01'),
  ('01a25101-7e05-7a10-8c21-3f5e0d9a2f05', 'student', '01a25100-7e02-7a10-8c21-3f5e0d9a2e02');
