-- Read-only audit log for the school (Play Store finding 4, decided by the user 2026-12-12): the
-- Principal and the Admin read their school's own audit_logs rows. No table change: audit_logs
-- already has RLS (school_read: school_id = current_school_id()) and stays append-only.
INSERT INTO "permissions" ("id", "key", "description") VALUES
  ('01a26688-9cb1-7222-8136-419251c91868', 'audit.read', 'Read the school''s audit log')
ON CONFLICT DO NOTHING;

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  ('01a26688-9cb1-70be-9b96-866f77bb0fca', 'principal', '01a26688-9cb1-7222-8136-419251c91868'),
  ('01a26688-9cb1-7629-9797-f78abe2ccc60', 'school_admin', '01a26688-9cb1-7222-8136-419251c91868')
ON CONFLICT DO NOTHING;
