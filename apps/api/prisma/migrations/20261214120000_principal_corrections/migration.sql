-- The Principal may correct attendance and marks (user decision 2026-12-09), under the same rules
-- as the Admin: past-day attendance changes need a reason and keep old/new values in the audit;
-- marks are corrected only after submit. attendance.mark lets the Principal reach the attendance
-- write routes; the Principal teaches no section, so every write is an audited correction.
INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a25a10-7e00-7a10-8c21-3f5e0d9a2e00', 'principal', '01a23636-5d02-7c33-8e43-5b701f1c3d03'), -- attendance.manage
  ('01a25a10-7e01-7a10-8c21-3f5e0d9a2e01', 'principal', '01a25000-7e03-7a10-8c21-3f5e0d9a2c03'), -- marks.correct
  ('01a25a10-7e02-7a10-8c21-3f5e0d9a2e02', 'principal', '01a23636-5d01-7b22-9d32-4a6f1e0b2d02')  -- attendance.mark
ON CONFLICT DO NOTHING;
