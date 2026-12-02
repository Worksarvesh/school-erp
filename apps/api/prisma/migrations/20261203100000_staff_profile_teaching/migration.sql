-- AlterTable
ALTER TABLE "staff" ADD COLUMN     "class_teacher_section_id" UUID,
ADD COLUMN     "gender" "gender";

-- CreateTable
CREATE TABLE "staff_subjects" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "staff_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,

    CONSTRAINT "staff_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "staff_subjects_school_id_staff_id_subject_id_key" ON "staff_subjects"("school_id", "staff_id", "subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_school_id_class_teacher_section_id_key" ON "staff"("school_id", "class_teacher_section_id");

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_school_id_class_teacher_section_id_fkey" FOREIGN KEY ("school_id", "class_teacher_section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_subjects" ADD CONSTRAINT "staff_subjects_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_subjects" ADD CONSTRAINT "staff_subjects_school_id_staff_id_fkey" FOREIGN KEY ("school_id", "staff_id") REFERENCES "staff"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_subjects" ADD CONSTRAINT "staff_subjects_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Only teaching staff can be a class teacher.
ALTER TABLE "staff"
  ADD CONSTRAINT staff_class_teacher_only_teaching CHECK (class_teacher_section_id IS NULL OR staff_type = 'teaching');

-- RLS: staff_subjects is visible and writable only inside its own school's context.
ALTER TABLE public.staff_subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON public.staff_subjects
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE ON public.staff_subjects FROM school_erp_app;
-- staff_subjects is a plain link (like class_subjects): rows are replaced when a teacher's subjects change.
REVOKE UPDATE ON public.staff_subjects FROM school_erp_app;
