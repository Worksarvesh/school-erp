-- Student App data: a student reads their own attendance, their section's timetable and the
-- published results of their exams; marks their own assignment done; Principal, VP and Admin
-- publish an exam's results. Additive only.

-- AlterTable
ALTER TABLE "exams" ADD COLUMN "results_published_at" TIMESTAMPTZ,
ADD COLUMN "results_published_by" UUID;

-- AlterTable
ALTER TABLE "homework_records" ADD COLUMN "student_done_at" TIMESTAMPTZ;

INSERT INTO "permissions" ("id", "key", "description", "grantable") VALUES
  ('01a26200-7e00-7a10-8c21-3f5e0d9a3a00', 'attendance.view_own', 'See your own attendance', false),
  ('01a26200-7e01-7a10-8c21-3f5e0d9a3a01', 'timetable.view_own', 'See your own class timetable', false),
  ('01a26200-7e02-7a10-8c21-3f5e0d9a3a02', 'results.view_own', 'See your own published exam results', false),
  ('01a26200-7e03-7a10-8c21-3f5e0d9a3a03', 'results.publish', 'Publish exam results to students', false);

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a26201-7e00-7a10-8c21-3f5e0d9a3b00', 'student', '01a26200-7e00-7a10-8c21-3f5e0d9a3a00'),
  ('01a26201-7e01-7a10-8c21-3f5e0d9a3b01', 'student', '01a26200-7e01-7a10-8c21-3f5e0d9a3a01'),
  ('01a26201-7e02-7a10-8c21-3f5e0d9a3b02', 'student', '01a26200-7e02-7a10-8c21-3f5e0d9a3a02'),
  ('01a26201-7e03-7a10-8c21-3f5e0d9a3b03', 'principal', '01a26200-7e03-7a10-8c21-3f5e0d9a3a03'),
  ('01a26201-7e04-7a10-8c21-3f5e0d9a3b04', 'vice_principal', '01a26200-7e03-7a10-8c21-3f5e0d9a3a03'),
  ('01a26201-7e05-7a10-8c21-3f5e0d9a3b05', 'school_admin', '01a26200-7e03-7a10-8c21-3f5e0d9a3a03');
