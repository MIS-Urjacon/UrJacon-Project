-- "Fix document" no longer picks one document: the Update popup lists every document of the case. The `fix_document` column of
-- migration 20261219100000 is not needed, so it and its CHECK are removed (issue_type 'Fix document' stays).
ALTER TABLE "issue_tracker" DROP CONSTRAINT "issue_tracker_fixdoc_chk";
ALTER TABLE "issue_tracker" DROP COLUMN "fix_document";
