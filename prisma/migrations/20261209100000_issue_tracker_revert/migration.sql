-- Issues & Problems: a Revert row. Type "Revert" = a case was sent back to an earlier page (data of the pages from there on is
-- deleted) and the row stays open until the case reaches the page it was reverted from again. Other rows keep issue_type ''.
ALTER TABLE "issue_tracker"
  ADD COLUMN "issue_type" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "revert_from_step" TEXT,
  ADD COLUMN "revert_to_step" TEXT;
ALTER TABLE "issue_tracker"
  ADD CONSTRAINT "issue_tracker_type_chk" CHECK (issue_type IN ('', 'Revert')),
  ADD CONSTRAINT "issue_tracker_revert_chk" CHECK (issue_type <> 'Revert' OR (revert_from_step IS NOT NULL AND revert_to_step IS NOT NULL));
