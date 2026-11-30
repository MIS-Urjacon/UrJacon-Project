-- DropIndex
DROP INDEX "document_receive_status_planned_date_idx";

-- DropIndex
DROP INDEX "document_verification_status_planned_date_idx";

-- DropIndex
DROP INDEX "login_pmsg_status_planned_date_idx";

-- DropIndex
DROP INDEX "name_correction_status_planned_date_idx";

-- DropIndex
DROP INDEX "owner_change_status_planned_date_idx";

-- DropIndex
DROP INDEX "make_agreement_status_planned_date_idx";

-- DropIndex
DROP INDEX "survey_list_status_planned_date_idx";

-- DropIndex
DROP INDEX "payment_work_start_status_planned_date_idx";

-- DropIndex
DROP INDEX "jansamarth_status_planned_date_idx";

-- DropIndex
DROP INDEX "bank_file_ready_status_planned_date_idx";

-- DropIndex
DROP INDEX "file_submission_in_bank_status_planned_date_idx";

-- DropIndex
DROP INDEX "phs_loan_decision_status_planned_date_idx";

-- DropIndex
DROP INDEX "bank_70_percent_status_planned_date_idx";

-- DropIndex
DROP INDEX "down_payment_status_planned_date_idx";

-- DropIndex
DROP INDEX "ask_90_percent_payment_status_planned_date_idx";

-- DropIndex
DROP INDEX "90_percent_payment_received_status_planned_date_idx";

-- DropIndex
DROP INDEX "check_for_approval_status_planned_date_idx";

-- DropIndex
DROP INDEX "subsidy_cheque_docs_status_planned_date_idx";

-- DropIndex
DROP INDEX "accounts_cash_receipt_status_planned_date_idx";

-- DropIndex
DROP INDEX "dispatch_status_planned_date_idx";

-- DropIndex
DROP INDEX "cash_dispatch_status_planned_date_idx";

-- DropIndex
DROP INDEX "assign_installer_status_planned_date_idx";

-- DropIndex
DROP INDEX "installation_pending_status_planned_date_idx";

-- DropIndex
DROP INDEX "bill_dcr_status_planned_date_idx";

-- DropIndex
DROP INDEX "portal_submission_status_planned_date_idx";

-- DropIndex
DROP INDEX "inspection_filing_status_planned_date_idx";

-- DropIndex
DROP INDEX "meter_installation_status_planned_date_idx";

-- DropIndex
DROP INDEX "je_site_inspection_status_planned_date_idx";

-- DropIndex
DROP INDEX "plant_commissioning_status_planned_date_idx";

-- DropIndex
DROP INDEX "portal_approval_status_planned_date_idx";

-- DropIndex
DROP INDEX "tariff_code_check_status_planned_date_idx";

-- DropIndex
DROP INDEX "final_30_percent_file_status_planned_date_idx";

-- DropIndex
DROP INDEX "final_30_percent_received_status_planned_date_idx";

-- DropIndex
DROP INDEX "subsidy_redeem_status_planned_date_idx";

-- DropIndex
DROP INDEX "subsidy_disbursal_status_planned_date_idx";

-- DropIndex
DROP INDEX "cheque_deposit_status_planned_date_idx";

-- DropIndex
DROP INDEX "balance_clearance_status_planned_date_idx";

-- DropIndex
DROP INDEX "warranty_handover_status_planned_date_idx";

-- AlterTable
ALTER TABLE "document_receive" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "document_verification" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "login_pmsg" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "name_correction" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "owner_change" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "make_agreement" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "survey_list" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "payment_work_start" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "jansamarth" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "bank_file_ready" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "file_submission_in_bank" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "phs_loan_decision" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "bank_70_percent" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "down_payment" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ask_90_percent_payment" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "90_percent_payment_received" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "check_for_approval" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "subsidy_cheque_docs" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "accounts_cash_receipt" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "dispatch" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "cash_dispatch" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "assign_installer" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "installation_pending" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "bill_dcr" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "portal_submission" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "inspection_filing" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "meter_installation" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "je_site_inspection" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "plant_commissioning" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "portal_approval" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "tariff_code_check" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "final_30_percent_file" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "final_30_percent_received" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "subsidy_redeem" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "subsidy_disbursal" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "cheque_deposit" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "balance_clearance" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "warranty_handover" DROP COLUMN "status",
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- DropEnum
DROP TYPE "PageStatus";

-- CreateIndex
CREATE INDEX "document_receive_actual_date_planned_date_idx" ON "document_receive"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "document_verification_actual_date_planned_date_idx" ON "document_verification"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "login_pmsg_actual_date_planned_date_idx" ON "login_pmsg"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "name_correction_actual_date_planned_date_idx" ON "name_correction"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "owner_change_actual_date_planned_date_idx" ON "owner_change"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "make_agreement_actual_date_planned_date_idx" ON "make_agreement"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "survey_list_actual_date_planned_date_idx" ON "survey_list"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "payment_work_start_actual_date_planned_date_idx" ON "payment_work_start"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "jansamarth_actual_date_planned_date_idx" ON "jansamarth"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "bank_file_ready_actual_date_planned_date_idx" ON "bank_file_ready"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "file_submission_in_bank_actual_date_planned_date_idx" ON "file_submission_in_bank"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "phs_loan_decision_actual_date_planned_date_idx" ON "phs_loan_decision"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "bank_70_percent_actual_date_planned_date_idx" ON "bank_70_percent"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "down_payment_actual_date_planned_date_idx" ON "down_payment"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "ask_90_percent_payment_actual_date_planned_date_idx" ON "ask_90_percent_payment"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "90_percent_payment_received_actual_date_planned_date_idx" ON "90_percent_payment_received"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "check_for_approval_actual_date_planned_date_idx" ON "check_for_approval"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "subsidy_cheque_docs_actual_date_planned_date_idx" ON "subsidy_cheque_docs"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "accounts_cash_receipt_actual_date_planned_date_idx" ON "accounts_cash_receipt"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "dispatch_actual_date_planned_date_idx" ON "dispatch"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "cash_dispatch_actual_date_planned_date_idx" ON "cash_dispatch"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "assign_installer_actual_date_planned_date_idx" ON "assign_installer"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "installation_pending_actual_date_planned_date_idx" ON "installation_pending"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "bill_dcr_actual_date_planned_date_idx" ON "bill_dcr"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "portal_submission_actual_date_planned_date_idx" ON "portal_submission"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "inspection_filing_actual_date_planned_date_idx" ON "inspection_filing"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "meter_installation_actual_date_planned_date_idx" ON "meter_installation"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "je_site_inspection_actual_date_planned_date_idx" ON "je_site_inspection"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "plant_commissioning_actual_date_planned_date_idx" ON "plant_commissioning"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "portal_approval_actual_date_planned_date_idx" ON "portal_approval"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "tariff_code_check_actual_date_planned_date_idx" ON "tariff_code_check"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "final_30_percent_file_actual_date_planned_date_idx" ON "final_30_percent_file"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "final_30_percent_received_actual_date_planned_date_idx" ON "final_30_percent_received"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "subsidy_redeem_actual_date_planned_date_idx" ON "subsidy_redeem"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "subsidy_disbursal_actual_date_planned_date_idx" ON "subsidy_disbursal"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "cheque_deposit_actual_date_planned_date_idx" ON "cheque_deposit"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "balance_clearance_actual_date_planned_date_idx" ON "balance_clearance"("actual_date", "planned_date");

-- CreateIndex
CREATE INDEX "warranty_handover_actual_date_planned_date_idx" ON "warranty_handover"("actual_date", "planned_date");


-- Move the last submit time out of "extra" into the new submitted_at column (stored as UTC).
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT table_name FROM information_schema.columns
           WHERE table_schema = 'public' AND column_name = 'submitted_at' LOOP
    EXECUTE format($q$UPDATE public.%I
      SET submitted_at = ((extra->>'submittedAt')::timestamptz AT TIME ZONE 'UTC'),
          extra = NULLIF(extra - 'submittedAt', '{}'::jsonb)
      WHERE extra ? 'submittedAt'$q$, t);
  END LOOP;
END $$;
