-- Guardian relation (father, mother, guardian) as a contact field on the student record, next to
-- guardian_name and guardian_phone. No account, link or membership: parent login is out of V1
-- (docs/decisions.md "Parent login out of V1, guardian = contact fields only").

-- CreateEnum
CREATE TYPE "guardian_relation" AS ENUM ('father', 'mother', 'guardian');

-- AlterTable
ALTER TABLE "students" ADD COLUMN "guardian_relation" "guardian_relation";
