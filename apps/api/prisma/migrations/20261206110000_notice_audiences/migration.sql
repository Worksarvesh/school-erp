-- Notice audiences as the school app offers them: everyone, all students, all staff, teaching
-- staff, non-teaching staff, or selected class sections.
ALTER TYPE "notice_audience" RENAME VALUE 'teachers' TO 'teaching_staff';
ALTER TYPE "notice_audience" ADD VALUE 'staff' BEFORE 'teaching_staff';
ALTER TYPE "notice_audience" ADD VALUE 'non_teaching_staff' AFTER 'teaching_staff';
