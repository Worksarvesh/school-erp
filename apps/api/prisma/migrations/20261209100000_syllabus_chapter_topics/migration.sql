-- School syllabus chapters: topics as a list (one entry per topic) instead of the catalogue's
-- comma-separated `subtopics` text. `subtopics` came with 20261208100000 on the same unreleased
-- branch and no released code reads it, so it is dropped here (no expand/contract needed).

ALTER TABLE "syllabus_chapters" ADD COLUMN "topics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "syllabus_chapters"
SET "topics" = ARRAY(
  SELECT btrim(t)
  FROM unnest(regexp_split_to_array("subtopics", '[,;\n]')) WITH ORDINALITY AS u(t, n)
  WHERE btrim(t) <> ''
  ORDER BY n
)
WHERE "subtopics" IS NOT NULL;

ALTER TABLE "syllabus_chapters" DROP COLUMN "subtopics";

-- Same limits as the API: at most 100 topics (each 1-300 characters, checked by the API).
ALTER TABLE "syllabus_chapters"
  ADD CONSTRAINT "syllabus_chapters_topics_count" CHECK (cardinality("topics") <= 100);
