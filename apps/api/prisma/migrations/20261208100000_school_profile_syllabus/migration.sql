-- CreateEnum
CREATE TYPE "school_board" AS ENUM ('state_board', 'cbse', 'icse', 'other');

-- CreateEnum
CREATE TYPE "minority_status" AS ENUM ('none', 'linguistic', 'religious');

-- CreateEnum
CREATE TYPE "syllabus_status" AS ENUM ('draft', 'published');

-- AlterTable
ALTER TABLE "schools" ADD COLUMN     "board" "school_board",
ADD COLUMN     "board_other" TEXT,
ADD COLUMN     "board_state" TEXT,
ADD COLUMN     "minority_detail" TEXT,
ADD COLUMN     "minority_status" "minority_status";

-- AlterTable
ALTER TABLE "sections" ADD COLUMN     "school_medium_id" UUID;

-- CreateTable
CREATE TABLE "school_mediums" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "language_code" TEXT NOT NULL,
    "semi_english" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "school_mediums_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabi" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "school_medium_id" UUID NOT NULL,
    "source_book_id" TEXT,
    "status" "syllabus_status" NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "syllabi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_chapters" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "syllabus_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "section" TEXT,
    "chapter_no" TEXT,
    "title" TEXT NOT NULL,
    "subtopics" TEXT,
    "source_chapter_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "syllabus_chapters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "school_mediums_school_id_id_key" ON "school_mediums"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "school_mediums_school_id_language_code_semi_english_key" ON "school_mediums"("school_id", "language_code", "semi_english");

-- CreateIndex
CREATE UNIQUE INDEX "syllabi_school_id_id_key" ON "syllabi"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "syllabi_school_id_academic_year_id_class_id_subject_id_scho_key" ON "syllabi"("school_id", "academic_year_id", "class_id", "subject_id", "school_medium_id");

-- CreateIndex
CREATE UNIQUE INDEX "syllabus_chapters_school_id_syllabus_id_sort_order_key" ON "syllabus_chapters"("school_id", "syllabus_id", "sort_order");

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_school_id_school_medium_id_fkey" FOREIGN KEY ("school_id", "school_medium_id") REFERENCES "school_mediums"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_mediums" ADD CONSTRAINT "school_mediums_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_school_id_academic_year_id_fkey" FOREIGN KEY ("school_id", "academic_year_id") REFERENCES "academic_years"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_school_id_class_id_fkey" FOREIGN KEY ("school_id", "class_id") REFERENCES "classes"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_school_id_subject_id_fkey" FOREIGN KEY ("school_id", "subject_id") REFERENCES "subjects"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_school_id_school_medium_id_fkey" FOREIGN KEY ("school_id", "school_medium_id") REFERENCES "school_mediums"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT "syllabus_chapters_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT "syllabus_chapters_school_id_syllabus_id_fkey" FOREIGN KEY ("school_id", "syllabus_id") REFERENCES "syllabi"("school_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-written below: profile rules, medium list, RLS, permission seed. Additive only: rolling back
-- the API leaves these columns and tables unused.

-- School profile rules (docs/decisions.md "School profile and school syllabus").
ALTER TABLE "schools" ADD CONSTRAINT schools_board_state_check
  CHECK ((board = 'state_board') = (board_state IS NOT NULL));
ALTER TABLE "schools" ADD CONSTRAINT schools_board_state_list_check
  CHECK (board_state IS NULL OR board_state IN ('Maharashtra'));
ALTER TABLE "schools" ADD CONSTRAINT schools_board_other_check
  CHECK ((board = 'other') = (coalesce(btrim(board_other), '') <> ''));
ALTER TABLE "schools" ADD CONSTRAINT schools_minority_detail_check
  CHECK (minority_detail IS NULL OR minority_status IN ('linguistic', 'religious'));

-- Mediums: the UDISE list (packages/shared-types MEDIUM_LANGUAGES); no semi-English English.
ALTER TABLE "school_mediums" ADD CONSTRAINT school_mediums_language_check
  CHECK (language_code IN ('assamese', 'bengali', 'gujarati', 'hindi', 'kannada', 'kashmiri',
    'konkani', 'malayalam', 'manipuri', 'marathi', 'nepali', 'odia', 'punjabi', 'sanskrit',
    'sindhi', 'tamil', 'telugu', 'urdu', 'english', 'other'));
ALTER TABLE "school_mediums" ADD CONSTRAINT school_mediums_semi_english_check
  CHECK (NOT (language_code = 'english' AND semi_english));

-- Syllabi: published_at is set exactly when published.
ALTER TABLE "syllabi" ADD CONSTRAINT syllabi_published_at_check
  CHECK ((status = 'published') = (published_at IS NOT NULL));

-- Chapters: reorder writes negative positions first, then flips them, so the plain unique index
-- never sees two rows at one position (no DEFERRABLE needed). 0 is never used.
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT syllabus_chapters_sort_order_check
  CHECK (sort_order <> 0);
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT syllabus_chapters_title_check
  CHECK (btrim(title) <> '');

CREATE INDEX "sections_school_id_school_medium_id_idx" ON "sections"("school_id", "school_medium_id");
CREATE INDEX "syllabi_school_id_school_medium_id_idx" ON "syllabi"("school_id", "school_medium_id");

-- RLS: each table is visible and writable only inside its own school's context.
ALTER TABLE public.school_mediums ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON public.school_mediums
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
ALTER TABLE public.syllabi ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON public.syllabi
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
ALTER TABLE public.syllabus_chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON public.syllabus_chapters
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE ON public.school_mediums FROM school_erp_app;
REVOKE TRUNCATE ON public.syllabi FROM school_erp_app;
REVOKE TRUNCATE ON public.syllabus_chapters FROM school_erp_app;
-- A medium is added or removed, never edited.
REVOKE UPDATE ON public.school_mediums FROM school_erp_app;

-- Permission: students and parents read published syllabi (keys: apps/api/src/tenancy/permissions.ts).
INSERT INTO "permissions" ("id", "key", "description") VALUES
  ('01a24ffd-6a57-749a-8fae-0cee2b6f654e', 'syllabus.view_own', 'View the published syllabus of your own class');
INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a24ffd-6a58-725c-b3e6-75a8c6c1bbf9', 'student', '01a24ffd-6a57-749a-8fae-0cee2b6f654e'),
  ('01a24ffd-6a59-7c88-a48c-b8ac6f4c8362', 'parent',  '01a24ffd-6a57-749a-8fae-0cee2b6f654e');
