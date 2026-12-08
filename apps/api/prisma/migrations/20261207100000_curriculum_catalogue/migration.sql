-- Curriculum catalogue (Maharashtra Board textbooks and chapters): global read-only reference data
-- (no school_id, not tenant-scoped), same model as school_directory.
-- No data here: it is loaded out of band with \copy as the owner role (see docs/decisions.md).

-- CreateTable
CREATE TABLE "curriculum_textbooks" (
    "book_id" TEXT NOT NULL,
    "board_code" TEXT NOT NULL,
    "academic_year" TEXT NOT NULL,
    "curriculum_framework" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "grade" SMALLINT NOT NULL,
    "streams" TEXT[],
    "medium" TEXT NOT NULL,
    "subject_code" TEXT,
    "subject_name" TEXT NOT NULL,
    "subject_name_original" TEXT NOT NULL,
    "subject_category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "theory_marks" SMALLINT,
    "marks_with_options" SMALLINT,
    "has_practical" BOOLEAN,
    "learning_outcomes" TEXT,
    "source_url" TEXT NOT NULL,
    "has_chapters" BOOLEAN NOT NULL,

    CONSTRAINT "curriculum_textbooks_pkey" PRIMARY KEY ("book_id"),
    CONSTRAINT "curriculum_textbooks_grade_check" CHECK ("grade" BETWEEN 1 AND 12),
    CONSTRAINT "curriculum_textbooks_stage_check"
      CHECK ("stage" IN ('Foundational', 'Preparatory', 'Middle', 'Secondary')),
    CONSTRAINT "curriculum_textbooks_streams_check"
      CHECK ("streams" <@ ARRAY['General', 'Common', 'Science', 'Commerce', 'Arts']::TEXT[])
);

-- CreateTable
CREATE TABLE "curriculum_chapters" (
    "id" UUID NOT NULL,
    "book_id" TEXT NOT NULL,
    "sort_order" SMALLINT NOT NULL,
    "section" TEXT,
    "chapter_no" TEXT,
    "title" TEXT NOT NULL,
    "subtopics" TEXT,
    "needs_review" BOOLEAN NOT NULL DEFAULT false,
    "review_reason" TEXT,

    CONSTRAINT "curriculum_chapters_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "curriculum_chapters_review_check" CHECK ("needs_review" = ("review_reason" IS NOT NULL))
);

-- CreateIndex
CREATE INDEX "curriculum_textbooks_board_code_academic_year_grade_medium_idx"
  ON "curriculum_textbooks"("board_code", "academic_year", "grade", "medium");
CREATE INDEX "curriculum_textbooks_subject_name_idx" ON "curriculum_textbooks"("subject_name");
CREATE UNIQUE INDEX "curriculum_chapters_book_id_sort_order_key" ON "curriculum_chapters"("book_id", "sort_order");
CREATE INDEX "curriculum_chapters_book_id_idx" ON "curriculum_chapters"("book_id") WHERE needs_review = false;

-- AddForeignKey
ALTER TABLE "curriculum_chapters" ADD CONSTRAINT "curriculum_chapters_book_id_fkey"
  FOREIGN KEY ("book_id") REFERENCES "curriculum_textbooks"("book_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-level security: the app role reads every row and writes none.
ALTER TABLE "curriculum_textbooks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "curriculum_chapters" ENABLE ROW LEVEL SECURITY;

-- The schema's default privileges give the app role SELECT, INSERT, UPDATE, DELETE; keep only SELECT.
REVOKE ALL ON "curriculum_textbooks" FROM school_erp_app;
REVOKE ALL ON "curriculum_chapters" FROM school_erp_app;
GRANT SELECT ON "curriculum_textbooks" TO school_erp_app;
GRANT SELECT ON "curriculum_chapters" TO school_erp_app;

CREATE POLICY curriculum_textbooks_app_read ON "curriculum_textbooks"
  FOR SELECT TO school_erp_app USING (true);
CREATE POLICY curriculum_chapters_app_read ON "curriculum_chapters"
  FOR SELECT TO school_erp_app USING (true);
