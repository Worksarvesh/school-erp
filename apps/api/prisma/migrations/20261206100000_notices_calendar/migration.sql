-- CreateEnum
CREATE TYPE "notice_audience" AS ENUM ('all', 'students', 'teachers', 'sections');

-- CreateEnum
CREATE TYPE "notice_status" AS ENUM ('published', 'withdrawn');

-- CreateEnum
CREATE TYPE "calendar_event_kind" AS ENUM ('public_holiday', 'school_holiday', 'vacation', 'exam_break', 'event');

-- CreateEnum
CREATE TYPE "calendar_audience" AS ENUM ('whole_school', 'students', 'staff');

-- CreateEnum
CREATE TYPE "calendar_event_status" AS ENUM ('active', 'cancelled');

-- CreateTable
CREATE TABLE "notices" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "audience" "notice_audience" NOT NULL,
    "important" BOOLEAN NOT NULL DEFAULT false,
    "publish_on" DATE NOT NULL,
    "expires_on" DATE,
    "status" "notice_status" NOT NULL DEFAULT 'published',
    "withdrawn_by" UUID,
    "withdrawn_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID NOT NULL,

    CONSTRAINT "notices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notice_sections" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "notice_id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notice_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calendar_events" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "calendar_event_kind" NOT NULL,
    "audience" "calendar_audience" NOT NULL DEFAULT 'whole_school',
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "description" TEXT,
    "status" "calendar_event_status" NOT NULL DEFAULT 'active',
    "approval_request_id" UUID,
    "cancelled_by" UUID,
    "cancelled_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notices_school_id_status_publish_on_idx" ON "notices"("school_id", "status", "publish_on");

-- CreateIndex
CREATE UNIQUE INDEX "notices_school_id_id_key" ON "notices"("school_id", "id");

-- CreateIndex
CREATE INDEX "notice_sections_school_id_section_id_idx" ON "notice_sections"("school_id", "section_id");

-- CreateIndex
CREATE UNIQUE INDEX "notice_sections_school_id_notice_id_section_id_key" ON "notice_sections"("school_id", "notice_id", "section_id");

-- CreateIndex
CREATE INDEX "calendar_events_school_id_status_starts_on_ends_on_idx" ON "calendar_events"("school_id", "status", "starts_on", "ends_on");

-- CreateIndex
CREATE UNIQUE INDEX "calendar_events_school_id_id_key" ON "calendar_events"("school_id", "id");

-- AddForeignKey
ALTER TABLE "notices" ADD CONSTRAINT "notices_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notice_sections" ADD CONSTRAINT "notice_sections_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notice_sections" ADD CONSTRAINT "notice_sections_school_id_notice_id_fkey" FOREIGN KEY ("school_id", "notice_id") REFERENCES "notices"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notice_sections" ADD CONSTRAINT "notice_sections_school_id_section_id_fkey" FOREIGN KEY ("school_id", "section_id") REFERENCES "sections"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------------------------
-- Hand-written: checks, row-level security, permissions.

ALTER TABLE "notices" ADD CONSTRAINT "notices_title_length" CHECK (char_length(title) BETWEEN 1 AND 200);
ALTER TABLE "notices" ADD CONSTRAINT "notices_dates" CHECK (expires_on IS NULL OR expires_on >= publish_on);
ALTER TABLE "notices" ADD CONSTRAINT "notices_withdrawn" CHECK ((status = 'withdrawn') = (withdrawn_at IS NOT NULL));
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_dates" CHECK (ends_on >= starts_on);
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_name_length" CHECK (char_length(name) BETWEEN 1 AND 200);
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_cancelled" CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL));

ALTER TABLE "notices" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "notices"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "notices" FROM school_erp_app;

ALTER TABLE "notice_sections" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "notice_sections"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE, UPDATE ON "notice_sections" FROM school_erp_app;

ALTER TABLE "calendar_events" ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON "calendar_events"
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON "calendar_events" FROM school_erp_app;

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a23637-6d00-7a10-8c21-3f5e0d9a1e01', 'notices.read', 'Read school notices', false),
  ('01a23637-6d01-7b22-9d32-4a6f1e0b2e02', 'notices.publish', 'Publish and withdraw school notices', false),
  ('01a23637-6d02-7c33-8e43-5b701f1c3e03', 'calendar.read', 'See the school calendar (holidays and events)', false),
  ('01a23637-6d03-7d44-9f54-6c8120fd4e04', 'calendar.manage', 'Add events and cancel calendar entries', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a23637-6d10-7a10-8c21-3f5e0d9a1e10', 'principal',          '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d11-7a10-8c21-3f5e0d9a1e11', 'vice_principal',     '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d12-7a10-8c21-3f5e0d9a1e12', 'school_admin',       '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d13-7a10-8c21-3f5e0d9a1e13', 'teacher',            '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d14-7a10-8c21-3f5e0d9a1e14', 'non_teaching_staff', '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d15-7a10-8c21-3f5e0d9a1e15', 'student',            '01a23637-6d00-7a10-8c21-3f5e0d9a1e01'),
  ('01a23637-6d16-7a10-8c21-3f5e0d9a1e16', 'principal',          '01a23637-6d01-7b22-9d32-4a6f1e0b2e02'),
  ('01a23637-6d17-7a10-8c21-3f5e0d9a1e17', 'vice_principal',     '01a23637-6d01-7b22-9d32-4a6f1e0b2e02'),
  ('01a23637-6d18-7a10-8c21-3f5e0d9a1e18', 'school_admin',       '01a23637-6d01-7b22-9d32-4a6f1e0b2e02'),
  ('01a23637-6d19-7a10-8c21-3f5e0d9a1e19', 'principal',          '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1a-7a10-8c21-3f5e0d9a1e1a', 'vice_principal',     '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1b-7a10-8c21-3f5e0d9a1e1b', 'school_admin',       '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1c-7a10-8c21-3f5e0d9a1e1c', 'teacher',            '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1d-7a10-8c21-3f5e0d9a1e1d', 'non_teaching_staff', '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1e-7a10-8c21-3f5e0d9a1e1e', 'student',            '01a23637-6d02-7c33-8e43-5b701f1c3e03'),
  ('01a23637-6d1f-7a10-8c21-3f5e0d9a1e1f', 'principal',          '01a23637-6d03-7d44-9f54-6c8120fd4e04'),
  ('01a23637-6d20-7a10-8c21-3f5e0d9a1e20', 'vice_principal',     '01a23637-6d03-7d44-9f54-6c8120fd4e04'),
  ('01a23637-6d21-7a10-8c21-3f5e0d9a1e21', 'school_admin',       '01a23637-6d03-7d44-9f54-6c8120fd4e04');
