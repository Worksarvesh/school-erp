-- School logo (pilot 2026-12-15): the object key of the logo in file storage, and who may replace it.
-- school.read (every member) already covers reading it through GET /v1/schools/:schoolId/logo.
ALTER TABLE "schools" ADD COLUMN "logo_key" TEXT;

INSERT INTO "permissions" ("id", "key", "description") VALUES
  ('01a25b00-7e00-7a10-8c21-3f5e0d9a2f00', 'school.logo.manage', 'Replace the school logo')
ON CONFLICT DO NOTHING;

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a25b00-7e01-7a10-8c21-3f5e0d9a2f01', 'principal',    '01a25b00-7e00-7a10-8c21-3f5e0d9a2f00'),
  ('01a25b00-7e02-7a10-8c21-3f5e0d9a2f02', 'school_admin', '01a25b00-7e00-7a10-8c21-3f5e0d9a2f00')
ON CONFLICT DO NOTHING;
