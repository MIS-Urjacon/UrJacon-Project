-- One Dispatch page for Loan, Cash and Subsidy Cheque cases: step "cashDispatch" is merged into step "dispatch".
-- Every Cash / Subsidy Cheque dispatch visit (and the cases waiting at it) now belongs to "dispatch".
-- Nothing is deleted: the old cash_dispatch rows stay, and every moved visit is marked case_steps.extra -> _db -> mergedFrom = "cashDispatch"
-- (to undo: set step_key back to 'cashDispatch' for those rows, and stage back for the cases that are not on Loan).

-- 1. The TPWODL reference (Odisha, Cash / Subsidy Cheque) is now a field of the Dispatch page.
ALTER TABLE "dispatch" ADD COLUMN "tpwodl_reference" TEXT;

-- 2. Copy the detail of every cash dispatch visit into the dispatch table.
INSERT INTO "dispatch" ("case_step_id", "dispatch_date", "material_list", "dispatched_by", "delivered_by", "tpwodl_reference")
SELECT cd."case_step_id", cd."dispatch_date", cd."material_list", cd."dispatched_by", cd."delivered_by", cd."tpwodl_reference"
FROM "cash_dispatch" cd
JOIN "case_steps" cs ON cs."id" = cd."case_step_id"
WHERE cs."step_key" = 'cashDispatch';

-- 3. Move the visits and the waiting cases to "dispatch".
UPDATE "case_steps"
SET "step_key" = 'dispatch',
    "extra" = coalesce("extra", '{}'::jsonb)
      || jsonb_build_object('_db', coalesce("extra" -> '_db', '{}'::jsonb) || '{"mergedFrom":"cashDispatch"}'::jsonb)
WHERE "step_key" = 'cashDispatch';
UPDATE "cases" SET "stage" = 'dispatch' WHERE "stage" = 'cashDispatch';
UPDATE "issues" SET "from_step" = 'dispatch' WHERE "from_step" = 'cashDispatch';
UPDATE "issue_tracker" SET "page_key" = 'dispatch' WHERE "page_key" = 'cashDispatch';
UPDATE "issue_tracker" SET "revert_from_step" = 'dispatch' WHERE "revert_from_step" = 'cashDispatch';
UPDATE "issue_tracker" SET "revert_to_step" = 'dispatch' WHERE "revert_to_step" = 'cashDispatch';
