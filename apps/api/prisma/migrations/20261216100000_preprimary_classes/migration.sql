-- Pre-primary classes. Expand-only: the grade range of a class widens from 1..12 to -2..12.
-- Nursery = -2, LKG (KG1) = -1, UKG (KG2) = 0, so ordering by grade puts them before Class 1.
-- Existing rows (1..12) stay valid. The curriculum catalogue stays 1..12 (no pre-primary books).
ALTER TABLE "classes" DROP CONSTRAINT classes_grade;
ALTER TABLE "classes" ADD CONSTRAINT classes_grade CHECK (grade BETWEEN -2 AND 12);
