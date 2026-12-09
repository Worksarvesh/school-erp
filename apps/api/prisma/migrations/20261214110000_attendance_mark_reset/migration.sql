-- Attendance Reset clears one student's mark for a day (back to unmarked), so the app role may
-- delete a mark row. Every reset is audited with the old status; RLS (school_isolation, ALL) still
-- limits it to the school in context. Registers stay undeletable.
GRANT DELETE ON "attendance_marks" TO school_erp_app;
