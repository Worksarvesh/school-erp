-- Browsing one state (no name) pages in udise_code order. Without this index the planner walks the
-- primary key and filters out every other state (8.6 s for Maharashtra on the full directory).
-- CreateIndex
CREATE INDEX "school_directory_state_code_udise_code_idx" ON "school_directory"("state_code", "udise_code");
