-- Login MIS keeps only: Discom Name, Sub Division Name, Consumer Number (= bp_sc_number), Consumer Name, Mobile No.,
-- Proposed Capacity (kWp) (owner decision, 2026-12-08). Every row of the file now means "logged in on the portal".
ALTER TABLE "login_mis"
  DROP COLUMN "application_no",
  DROP COLUMN "circle_name",
  DROP COLUMN "division_name",
  DROP COLUMN "login_status",
  DROP COLUMN "logged_in",
  DROP COLUMN "submitted_on",
  DROP COLUMN "reverification",
  DROP COLUMN "duplicate_sr_no";
