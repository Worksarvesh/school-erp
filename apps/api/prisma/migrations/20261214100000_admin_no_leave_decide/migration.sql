-- Staff leave is decided by the Principal or a Vice Principal only (user decision 2026-12-09).
-- leave.decide is already not grantable, so no per-member grant can hand it back to an Admin.
DELETE FROM "role_permissions"
  WHERE "role" = 'school_admin'
    AND "permission_id" = '01a24bb0-7e03-7a10-8c21-3f5e0d9a2a03'; -- leave.decide
