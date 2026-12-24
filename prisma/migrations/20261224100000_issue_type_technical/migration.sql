-- Issues & Problems > Report issue > Report Type "Technical Issue". Only widens the allowed values; no row changes.
ALTER TABLE "issue_tracker" DROP CONSTRAINT IF EXISTS "issue_tracker_type_chk";
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_type_chk" CHECK (issue_type IN ('', 'Revert', 'Fix deal', 'Service Issue', 'Technical Issue'));
