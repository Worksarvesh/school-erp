-- AlterTable: UI language of the apps. Additive (NOT NULL with a default), safe to roll back.
ALTER TABLE "users" ADD COLUMN "preferred_language" VARCHAR(2) NOT NULL DEFAULT 'en';

ALTER TABLE "users" ADD CONSTRAINT "users_preferred_language_check"
  CHECK ("preferred_language" IN ('en', 'hi', 'mr'));

-- A user changes their own language through withUserContext (the existing users write policy
-- already limits UPDATE to the caller's own row with no school context).
GRANT UPDATE ("preferred_language") ON public.users TO school_erp_app;
