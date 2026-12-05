-- Locality and cluster from UDISE, so principals can tell same-name schools apart.
-- AlterTable
ALTER TABLE "school_directory" ADD COLUMN "village" TEXT,
ADD COLUMN "cluster" TEXT;
