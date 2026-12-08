-- Security hardening L1 (2026-12-08): the requester of an approved staff or student addition gets
-- the new account's sign-in details once. The API sets this when it issues them; a second call is 409.
ALTER TABLE "approval_requests" ADD COLUMN "credentials_issued_at" TIMESTAMPTZ;
