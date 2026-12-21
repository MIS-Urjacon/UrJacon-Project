-- 1) Issue Type "Fix document" is now "Fix deal" (documents, names or any other correction of the deal).
ALTER TABLE "issue_tracker" DROP CONSTRAINT "issue_tracker_type_chk";
UPDATE "issue_tracker" SET issue_type = 'Fix deal' WHERE issue_type = 'Fix document';
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_type_chk" CHECK (issue_type IN ('', 'Revert', 'Fix deal'));

-- 2) Issue category, set by the person who handles the issue (not by the reporter): '' (not set yet), 'Major' or 'Minor'.
--    "Deal lost" and "Resolved" are not stored here: they come from the issue itself (Reject Deal closes it, resolved_at).
ALTER TABLE "issue_tracker" ADD COLUMN "category" TEXT NOT NULL DEFAULT '';
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_category_chk" CHECK (category IN ('', 'Major', 'Minor'));
