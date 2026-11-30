-- Link Issues & Problems with the case issue flow (Report Issue / Login Hold / JE reject / Portal revert):
-- page_key = the page (step key) the problem is on; case_issue_at = reported_at of the linked case issue.
ALTER TABLE "issue_tracker" ADD COLUMN "page_key" TEXT NOT NULL DEFAULT '';
ALTER TABLE "issue_tracker" ADD COLUMN "case_issue_at" TIMESTAMPTZ(3);
-- One tracker row per case issue (a retry never creates a second one).
CREATE UNIQUE INDEX "issue_tracker_case_issue_key" ON "issue_tracker"("case_id", "case_issue_at") WHERE "case_issue_at" IS NOT NULL;
