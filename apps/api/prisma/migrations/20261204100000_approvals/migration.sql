-- CreateEnum
CREATE TYPE "approval_type" AS ENUM ('student_admission', 'teacher_addition', 'non_teaching_staff_addition', 'setup_change', 'academic_year', 'holiday', 'fee_structure', 'timetable', 'timetable_publication', 'staff_leave', 'room_swap', 'results_publication', 'teacher_assignment_change', 'fees_allocation');

-- CreateEnum
CREATE TYPE "approval_status" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateTable
CREATE TABLE "approval_requests" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "type" "approval_type" NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "title" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT '',
    "detail" TEXT NOT NULL DEFAULT '',
    "requested_by" UUID NOT NULL,
    "requester_role" "role" NOT NULL,
    "status" "approval_status" NOT NULL DEFAULT 'pending',
    "decided_by" UUID,
    "decided_role" "role",
    "decided_at" TIMESTAMPTZ,
    "decision_note" TEXT,
    "reject_reason" TEXT,
    "applied_ref" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "approval_requests_school_id_status_idx" ON "approval_requests"("school_id", "status");

-- CreateIndex
CREATE INDEX "approval_requests_school_id_requested_by_idx" ON "approval_requests"("school_id", "requested_by");

-- CreateIndex
CREATE UNIQUE INDEX "approval_requests_school_id_id_key" ON "approval_requests"("school_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "school_memberships_school_id_id_key" ON "school_memberships"("school_id", "id");

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_school_id_requested_by_fkey" FOREIGN KEY ("school_id", "requested_by") REFERENCES "school_memberships"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_school_id_decided_by_fkey" FOREIGN KEY ("school_id", "decided_by") REFERENCES "school_memberships"("school_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- -------------------------------------------------------------------------------------------------
-- Hand-written: checks, RLS, permissions (slice 3 rest, approvals engine)
-- -------------------------------------------------------------------------------------------------

-- A decided request has a decision time; a pending one has none (a cancel records the time too).
-- A rejection always carries a reason. A request is never decided by the member who made it.
ALTER TABLE "approval_requests"
  ADD CONSTRAINT approval_requests_decided CHECK (
    (status = 'pending') = (decided_at IS NULL)
  ),
  ADD CONSTRAINT approval_requests_reject_reason CHECK (
    status <> 'rejected' OR length(btrim(coalesce(reject_reason, ''))) > 0
  ),
  -- (A Principal's own request is applied directly and records the Principal as the decider.)
  ADD CONSTRAINT approval_requests_not_self CHECK (
    decided_by IS NULL OR decided_by <> requested_by OR requester_role = 'principal'
  ),
  ADD CONSTRAINT approval_requests_payload_object CHECK (jsonb_typeof(payload) = 'object');

-- RLS: visible and writable only inside its own school's context.
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY school_isolation ON public.approval_requests
  USING (school_id = public.current_school_id())
  WITH CHECK (school_id = public.current_school_id());
REVOKE TRUNCATE, DELETE ON public.approval_requests FROM school_erp_app;

-- Permissions (keys must match apps/api/src/tenancy/permissions.ts) --------------------------------
INSERT INTO "permissions" ("id", "key", "description") VALUES
  ('01a23633-5d00-7a10-8c21-3f5e0d9a1b01', 'approvals.request', 'Send requests for approval and follow your own requests'),
  ('01a23633-5d01-7b22-9d32-4a6f1e0b2c02', 'approvals.decide', 'Approve or reject requests from other staff');

INSERT INTO "role_permissions" ("id", "role", "permission_id") VALUES
  -- approvals.request: every staff member
  ('01a23633-5d02-7c33-8e43-5b701f1c3d03', 'principal',          '01a23633-5d00-7a10-8c21-3f5e0d9a1b01'),
  ('01a23633-5d03-7d44-9f54-6c8120fd4e04', 'school_admin',       '01a23633-5d00-7a10-8c21-3f5e0d9a1b01'),
  ('01a23633-5d04-7e55-8a65-7d9231ae5f05', 'vice_principal',     '01a23633-5d00-7a10-8c21-3f5e0d9a1b01'),
  ('01a23633-5d05-7f66-9b76-8ea342bf6a06', 'teacher',            '01a23633-5d00-7a10-8c21-3f5e0d9a1b01'),
  ('01a23633-5d06-7a77-8c87-9fb453c07b07', 'non_teaching_staff', '01a23633-5d00-7a10-8c21-3f5e0d9a1b01'),
  -- approvals.decide: Vice Principal and Principal (APPROVERS in approval-rules.ts)
  ('01a23633-5d07-7b88-9d98-a0c564d18c08', 'principal',          '01a23633-5d01-7b22-9d32-4a6f1e0b2c02'),
  ('01a23633-5d08-7c99-8ea9-b1d675e29d09', 'vice_principal',     '01a23633-5d01-7b22-9d32-4a6f1e0b2c02');
