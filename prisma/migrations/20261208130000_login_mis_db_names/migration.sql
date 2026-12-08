-- Login MIS table: only discom_name, sub_division_name, bp_sc_number, customer_name, mobile_number, proposed_capacity
-- (owner decision, 2026-12-08), plus id / version / updated_at. The upload book-keeping columns are removed.
ALTER TABLE "login_mis" RENAME COLUMN "consumer_name" TO "customer_name";
ALTER TABLE "login_mis" RENAME COLUMN "mobile_no" TO "mobile_number";
ALTER TABLE "login_mis"
  DROP COLUMN "file_name",
  DROP COLUMN "uploaded_by",
  DROP COLUMN "first_uploaded_at",
  DROP COLUMN "last_uploaded_at",
  DROP COLUMN "upload_count";
