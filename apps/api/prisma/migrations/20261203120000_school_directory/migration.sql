-- National UDISE school directory: global read-only reference data (no school_id, not tenant-scoped).
-- No data here: it is loaded out of band with \copy as the owner role.

-- Supabase installs pg_trgm in the `extensions` schema. Where it is missing (Docker dev/test), put it there too.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE SCHEMA IF NOT EXISTS extensions;
    CREATE EXTENSION pg_trgm WITH SCHEMA extensions;
  END IF;
END $$;

-- CreateTable
CREATE TABLE "school_directory" (
    "udise_code" TEXT NOT NULL,
    "name" TEXT,
    "state_code" SMALLINT,
    "state" TEXT,
    "district" TEXT,
    "block" TEXT,
    "pincode" INTEGER,
    "category" TEXT,
    "management" TEXT,
    "class_from" SMALLINT,
    "class_to" SMALLINT,
    "board" TEXT,

    CONSTRAINT "school_directory_pkey" PRIMARY KEY ("udise_code")
);

-- CreateIndex
CREATE INDEX "school_directory_state_code_district_idx" ON "school_directory"("state_code", "district");

-- CreateIndex
CREATE INDEX "school_directory_pincode_idx" ON "school_directory"("pincode") WHERE pincode IS NOT NULL;

-- CreateIndex
CREATE INDEX "school_directory_name_idx" ON "school_directory" USING GIN ("name" extensions.gin_trgm_ops);

-- Row-level security: the app role reads every row and writes none.
ALTER TABLE "school_directory" ENABLE ROW LEVEL SECURITY;

-- The schema's default privileges give the app role SELECT, INSERT, UPDATE, DELETE; keep only SELECT.
REVOKE ALL ON "school_directory" FROM school_erp_app;
GRANT SELECT ON "school_directory" TO school_erp_app;

CREATE POLICY school_directory_app_read ON "school_directory"
  FOR SELECT TO school_erp_app USING (true);
