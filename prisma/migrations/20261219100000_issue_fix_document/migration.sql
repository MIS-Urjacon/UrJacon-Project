-- Issues & Problems: issue type "Fix document" (a customer document must be uploaded again). `fix_document` is the document
-- (aadhaar, pan, passbook, bill, terracePhoto, ownership); the re-upload replaces that document's files on the case's latest
-- Document Receive row. Other rows keep issue_type '' / 'Revert' and fix_document ''.
ALTER TABLE "issue_tracker" ADD COLUMN "fix_document" TEXT NOT NULL DEFAULT '';
ALTER TABLE "issue_tracker" DROP CONSTRAINT "issue_tracker_type_chk";
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_type_chk" CHECK (issue_type IN ('', 'Revert', 'Fix document'));
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_fixdoc_chk" CHECK (issue_type <> 'Fix document' OR fix_document <> '');
