-- Forgiving name search: "jd", "j.d" and "J.D." all match "J.D. PATIL ...".
-- Generated column: Prisma has no syntax for it, so the model declares the expression as a
-- dbgenerated default, which is how Prisma introspects it (no drift). Postgres fills it for existing
-- rows and keeps it in step; nothing writes it.

-- The search calls extensions.similarity(). Supabase already lets every role use that schema; the
-- Docker database (schema created by the directory migration) needs the grant.
DO $$
BEGIN
  IF NOT has_schema_privilege('school_erp_app', 'extensions', 'USAGE') THEN
    GRANT USAGE ON SCHEMA extensions TO school_erp_app;
  END IF;
END $$;

-- AlterTable
ALTER TABLE "school_directory" ADD COLUMN "name_norm" TEXT
  GENERATED ALWAYS AS (lower(regexp_replace(name, '[^a-zA-Z0-9]', '', 'g'))) STORED;

-- CreateIndex
CREATE INDEX "school_directory_name_norm_idx" ON "school_directory" USING GIN ("name_norm" extensions.gin_trgm_ops);
