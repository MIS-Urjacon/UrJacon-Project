-- Login MIS now follows the portal's MIS export: Application Number, Discom Name, Circle Name, Division Name,
-- Sub Division Name, Consumer Number (= bp_sc_number), Consumer Name, Mobile No., Proposed Capacity (kWp), Status,
-- Submitted On, Reverification, Duplicate Sr. No. (the table was empty when this ran).
ALTER TABLE "login_mis" RENAME COLUMN "login_date" TO "submitted_on";
ALTER TABLE "login_mis" DROP COLUMN "remark";
ALTER TABLE "login_mis"
  ADD COLUMN "discom_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "circle_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "division_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "sub_division_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "consumer_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "mobile_no" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "proposed_capacity" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "reverification" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "duplicate_sr_no" TEXT NOT NULL DEFAULT '';
