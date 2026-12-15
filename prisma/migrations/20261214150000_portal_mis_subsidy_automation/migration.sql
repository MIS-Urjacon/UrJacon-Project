-- Portal MIS now carries the dates/reference needed to auto-complete portal approval,
-- subsidy redeem and subsidy disbursal. status_changed_at changes only when the portal
-- status changes, so an unrelated re-upload does not rewrite the workflow dates.
ALTER TABLE "login_mis"
  ADD COLUMN "status_changed_at" TIMESTAMPTZ(3),
  ADD COLUMN "portal_approval_date" DATE,
  ADD COLUMN "subsidy_redeem_date" DATE,
  ADD COLUMN "subsidy_reference" TEXT,
  ADD COLUMN "central_disbursal_date" DATE,
  ADD COLUMN "state_disbursal_date" DATE;

UPDATE "login_mis" SET "status_changed_at" = "updated_at" WHERE "status_changed_at" IS NULL;
ALTER TABLE "login_mis" ALTER COLUMN "status_changed_at" SET DEFAULT now();
ALTER TABLE "login_mis" ALTER COLUMN "status_changed_at" SET NOT NULL;

-- Existing Cash cases were allowed to reach Subsidy Redeem before their balance was
-- cleared. Close that open visit and put them at Balance Clearance. Once cleared, the
-- application opens a fresh Subsidy Redeem attempt and MIS automation can complete it.
WITH affected AS (
  SELECT c.id
  FROM "cases" c
  JOIN "payment_work_start" p ON p."case_id" = c.id AND p."actual_date" IS NOT NULL
  WHERE c."stage" = 'subsidyRedeem'
    AND p."payment_mode" = 'Cash'
    AND NOT EXISTS (
      SELECT 1 FROM "balance_clearance" b
      WHERE b."case_id" = c.id AND b."actual_date" IS NOT NULL
    )
)
UPDATE "subsidy_redeem" r
SET "closed_at" = now()
WHERE r."case_id" IN (SELECT id FROM affected)
  AND r."actual_date" IS NULL
  AND r."closed_at" IS NULL;

WITH affected AS (
  SELECT c.id
  FROM "cases" c
  JOIN "payment_work_start" p ON p."case_id" = c.id AND p."actual_date" IS NOT NULL
  WHERE c."stage" = 'subsidyRedeem'
    AND p."payment_mode" = 'Cash'
    AND NOT EXISTS (
      SELECT 1 FROM "balance_clearance" b
      WHERE b."case_id" = c.id AND b."actual_date" IS NOT NULL
    )
), next_attempt AS (
  SELECT a.id, COALESCE(MAX(b."attempt"), 0) + 1 AS attempt
  FROM affected a
  LEFT JOIN "balance_clearance" b ON b."case_id" = a.id
  GROUP BY a.id
)
INSERT INTO "balance_clearance" ("case_id", "attempt", "timestamp", "planned_date")
SELECT id, attempt, now(), now() FROM next_attempt
ON CONFLICT ("case_id", "attempt") DO NOTHING;

WITH affected AS (
  SELECT c.id
  FROM "cases" c
  JOIN "payment_work_start" p ON p."case_id" = c.id AND p."actual_date" IS NOT NULL
  WHERE c."stage" = 'subsidyRedeem'
    AND p."payment_mode" = 'Cash'
    AND NOT EXISTS (
      SELECT 1 FROM "balance_clearance" b
      WHERE b."case_id" = c.id AND b."actual_date" IS NOT NULL
    )
)
UPDATE "cases" c SET "stage" = 'balanceClearance', "updated_at" = now()
WHERE c.id IN (SELECT id FROM affected);
