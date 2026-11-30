-- Core + detail design: steps / hold_codes masters, case_steps (one row per page visit, full history),
-- page detail tables (own fields only), attachments, audit_log, timestamptz, master foreign keys,
-- CHECK constraints, version (optimistic lock) and audit triggers.
-- The old tables are moved to schema "legacy", the new ones are created, the data is copied, then "legacy" is dropped.
BEGIN;
SET LOCAL timezone = 'UTC';

CREATE SCHEMA legacy;
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' LOOP
    EXECUTE format('ALTER TABLE public.%I SET SCHEMA legacy', t);
  END LOOP;
END $$;
ALTER TYPE public."Role" SET SCHEMA legacy;

-- ======================================================== new tables (prisma migrate diff)
-- CreateSchema

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'user', 'management', 'marketing', 'crm', 'processing', 'login', 'documentation', 'banking', 'accounts', 'dispatch', 'service', 'discom');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "role" "Role" NOT NULL DEFAULT 'user',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "pages" JSONB,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "masters" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "masters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_default_assignees" (
    "page_slug" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "page_default_assignees_pkey" PRIMARY KEY ("page_slug","user_id")
);

-- CreateTable
CREATE TABLE "steps" (
    "step_key" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "group_name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "tat_days" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "can_hold" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "steps_pkey" PRIMARY KEY ("step_key")
);

-- CreateTable
CREATE TABLE "hold_codes" (
    "code" TEXT NOT NULL,
    "reason" TEXT NOT NULL,

    CONSTRAINT "hold_codes_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMPTZ(3),
    "actual_date" TIMESTAMPTZ(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "lead_stage" TEXT NOT NULL DEFAULT 'new',
    "lost_reason" TEXT NOT NULL DEFAULT '',
    "created_by" TEXT,
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ(3),
    "converted_case_id" TEXT,
    "converted_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "customer_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "village" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "location_accuracy" DECIMAL(10,2),
    "location_captured_at" TIMESTAMPTZ(3),
    "bp_sc_number" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT '',
    "agent" TEXT NOT NULL DEFAULT '',
    "monthly_bill" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "kw_wanted" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "product_interested" TEXT NOT NULL DEFAULT '',
    "pricing" TEXT NOT NULL DEFAULT '',
    "payment_mode" TEXT NOT NULL DEFAULT '',
    "temperature" TEXT NOT NULL DEFAULT 'Follow up Required',
    "outcome" TEXT NOT NULL DEFAULT '',
    "visit_by" TEXT NOT NULL DEFAULT '',
    "quotation_reference" TEXT NOT NULL DEFAULT '',
    "remark" TEXT NOT NULL DEFAULT '',
    "commission" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deal_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "branch" TEXT,
    "branch_type" TEXT NOT NULL DEFAULT 'branch',
    "dealer" TEXT,
    "dealer_type" TEXT NOT NULL DEFAULT 'dealer',
    "liaisoning" TEXT,
    "liaisoning_type" TEXT NOT NULL DEFAULT 'liaisoning',
    "route" TEXT,
    "route_type" TEXT NOT NULL DEFAULT 'route',
    "product_code" TEXT NOT NULL DEFAULT '',
    "brand" TEXT NOT NULL DEFAULT '',
    "doc_aadhaar" BOOLEAN NOT NULL DEFAULT false,
    "doc_pan" BOOLEAN NOT NULL DEFAULT false,
    "doc_passbook" BOOLEAN NOT NULL DEFAULT false,
    "doc_bill" BOOLEAN NOT NULL DEFAULT false,
    "doc_terrace_photo" BOOLEAN NOT NULL DEFAULT false,
    "extra" JSONB,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_tracker" (
    "id" SERIAL NOT NULL,
    "lead_id" TEXT NOT NULL,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMPTZ(3),
    "actual_date" TIMESTAMPTZ(3),
    "contact_type" TEXT NOT NULL DEFAULT '',
    "response" TEXT NOT NULL DEFAULT '',
    "next_follow_up" TIMESTAMPTZ(3),
    "visit_by" TEXT NOT NULL DEFAULT '',
    "remark" TEXT NOT NULL DEFAULT '',
    "by_user" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "call_tracker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotation" (
    "id" SERIAL NOT NULL,
    "lead_id" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMPTZ(3),
    "actual_date" TIMESTAMPTZ(3),
    "status" TEXT NOT NULL DEFAULT 'draft',
    "reference" TEXT NOT NULL DEFAULT '',
    "number" TEXT NOT NULL DEFAULT '',
    "revision_reason" TEXT NOT NULL DEFAULT '',
    "sent_by" TEXT,
    "channel" TEXT NOT NULL DEFAULT '',
    "entity" TEXT NOT NULL DEFAULT '',
    "system_type" TEXT NOT NULL DEFAULT '',
    "dcr_type" TEXT NOT NULL DEFAULT '',
    "grid_type" TEXT NOT NULL DEFAULT '',
    "kw_wanted" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "price" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "central_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "state_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "panel_count" INTEGER NOT NULL DEFAULT 0,
    "panel_wp" INTEGER NOT NULL DEFAULT 0,
    "panel_brand" TEXT NOT NULL DEFAULT '',
    "inverter" TEXT NOT NULL DEFAULT '',
    "meter" TEXT NOT NULL DEFAULT '',
    "included" TEXT NOT NULL DEFAULT '',
    "prepared_by" TEXT NOT NULL DEFAULT '',
    "prepared_by_role" TEXT NOT NULL DEFAULT '',
    "payment_mode" TEXT NOT NULL DEFAULT '',
    "product_code" TEXT NOT NULL DEFAULT '',
    "validity_days" INTEGER NOT NULL DEFAULT 15,
    "notes" TEXT NOT NULL DEFAULT '',
    "terms" TEXT NOT NULL DEFAULT '',
    "proposal" JSONB,
    "extra" JSONB,

    CONSTRAINT "quotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "workflow_version" INTEGER NOT NULL DEFAULT 3,
    "stage" TEXT NOT NULL DEFAULT 'documentReceive',
    "version" INTEGER NOT NULL DEFAULT 1,
    "bp_sc_number" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "village" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT 'Chhattisgarh',
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "location_accuracy" DECIMAL(10,2),
    "location_captured_at" TIMESTAMPTZ(3),
    "lead_source" TEXT NOT NULL DEFAULT '',
    "lead_date" TIMESTAMPTZ(3),
    "field_staff" TEXT NOT NULL DEFAULT '',
    "commission" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deal_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "kw_wanted" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "central_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "state_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "preferred_payment_mode" TEXT NOT NULL DEFAULT '',
    "branch" TEXT,
    "branch_type" TEXT NOT NULL DEFAULT 'branch',
    "dealer" TEXT,
    "dealer_type" TEXT NOT NULL DEFAULT 'dealer',
    "liaisoning" TEXT,
    "liaisoning_type" TEXT NOT NULL DEFAULT 'liaisoning',
    "route" TEXT,
    "route_type" TEXT NOT NULL DEFAULT 'route',
    "product_code" TEXT NOT NULL DEFAULT '',
    "brand" TEXT NOT NULL DEFAULT '',
    "extra" JSONB,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_steps" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "step_key" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMPTZ(3),
    "actual_date" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "hold_code" TEXT,
    "hold_reason" TEXT,
    "retry_date" DATE,
    "work_status" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "extra" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "case_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" SERIAL NOT NULL,
    "lead_id" TEXT,
    "case_id" TEXT,
    "case_step_id" INTEGER,
    "quotation_id" INTEGER,
    "issue_id" INTEGER,
    "kind" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "path" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "mime_type" TEXT NOT NULL DEFAULT '',
    "uploaded_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "table_name" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "old_data" JSONB,
    "new_data" JSONB,
    "changed_by" TEXT,
    "changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_details_sent" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_by" TEXT NOT NULL DEFAULT '',
    "channel" TEXT NOT NULL DEFAULT 'whatsapp',
    "message" TEXT NOT NULL DEFAULT '',
    "amount" DECIMAL(14,2),
    "mobile" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "payment_details_sent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issues" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "from_step" TEXT NOT NULL,
    "issue_type" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'open',
    "reported_by" TEXT NOT NULL DEFAULT '',
    "reported_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(3),
    "resolved_by" TEXT NOT NULL DEFAULT '',
    "from_label" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assign_work" (
    "id" TEXT NOT NULL,
    "record_type" TEXT NOT NULL,
    "lead_id" TEXT,
    "case_id" TEXT,
    "page" TEXT NOT NULL DEFAULT '',
    "page_label" TEXT NOT NULL DEFAULT '',
    "action" TEXT NOT NULL DEFAULT 'assigned',
    "kind" TEXT NOT NULL DEFAULT 'temporary',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "assigned_to_id" TEXT,
    "assigned_to_name" TEXT NOT NULL DEFAULT '',
    "assigned_by_name" TEXT NOT NULL DEFAULT '',
    "assigned_on" DATE,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seen_at" TIMESTAMPTZ(3),

    CONSTRAINT "assign_work_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_receive" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "received_through" TEXT,
    "received_date" DATE,
    "system_type" TEXT,
    "payment_mode" TEXT,
    "system_size_kw" DECIMAL(14,2),
    "system_price" DECIMAL(14,2),
    "central_subsidy" DECIMAL(14,2),
    "state_subsidy" DECIMAL(14,2),
    "product_code" TEXT,
    "panel" TEXT,
    "brand" TEXT,
    "aadhaar_name" TEXT,
    "aadhaar_matched" BOOLEAN,
    "aadhaar_status" TEXT,
    "pan_name" TEXT,
    "pan_matched" BOOLEAN,
    "pan_status" TEXT,
    "passbook_name" TEXT,
    "passbook_matched" BOOLEAN,
    "passbook_status" TEXT,
    "bill_name" TEXT,
    "bill_matched" BOOLEAN,
    "bill_status" TEXT,
    "correction_type" TEXT,
    "correction_reason" TEXT,
    "verification_result" TEXT,

    CONSTRAINT "document_receive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_verification" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "aadhaar_verified" BOOLEAN,
    "pan_verified" BOOLEAN,
    "passbook_verified" BOOLEAN,
    "bill_verified" BOOLEAN,

    CONSTRAINT "document_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_pmsg" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "login_check" TEXT,
    "application_no" TEXT,
    "route" TEXT,

    CONSTRAINT "login_pmsg_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "name_correction" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "corrected_name" TEXT,

    CONSTRAINT "name_correction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_change" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "new_owner_name" TEXT,

    CONSTRAINT "owner_change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "make_agreement" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "agreement_date" DATE,
    "stamp_amount" DECIMAL(14,2),

    CONSTRAINT "make_agreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_list" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "survey_date" DATE,
    "surveyor_name" TEXT,
    "smart_meter_present" TEXT,
    "material_needed" TEXT,
    "phase_type" TEXT,
    "connection_category" TEXT,
    "meter_type" TEXT,
    "roof_type" TEXT,
    "mounting_type" TEXT,
    "structure_size" TEXT,
    "roof_orientation" TEXT,
    "roof_condition" TEXT,
    "roof_age" DECIMAL(14,2),
    "usable_area" DECIMAL(14,2),
    "shading" TEXT,
    "access_details" TEXT,
    "materials_available" JSONB,
    "panel_inverter_distance" DECIMAL(14,2),
    "inverter_db_distance" DECIMAL(14,2),
    "earthing_distance" DECIMAL(14,2),
    "ventilation" TEXT,
    "wifi_lan" TEXT,
    "vehicle_access" TEXT,
    "ladder_needed" TEXT,
    "storage_available" TEXT,
    "obstacles" TEXT,
    "installation_date" DATE,
    "photos_taken" JSONB,
    "surveyor_remarks" TEXT,

    CONSTRAINT "survey_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_work_start" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "payment_mode" TEXT,
    "corridor" TEXT,

    CONSTRAINT "payment_work_start_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jansamarth" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "approval_date" DATE,

    CONSTRAINT "jansamarth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_file_ready" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "bank" TEXT,
    "bank_branch" TEXT,
    "bank_quotation" DECIMAL(14,2),
    "responsible_person" TEXT,
    "responsible_person_type" TEXT NOT NULL DEFAULT 'responsiblePerson',
    "bank_route" TEXT,
    "bank_route_type" TEXT NOT NULL DEFAULT 'route',
    "bank_office" TEXT,

    CONSTRAINT "bank_file_ready_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phs_loan_decision" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "loan_decision" TEXT,
    "sanctioned_amount" DECIMAL(14,2),
    "rejection_reason" TEXT,

    CONSTRAINT "phs_loan_decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_70_percent" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "amount_received" DECIMAL(14,2),

    CONSTRAINT "bank_70_percent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "down_payment" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "amount_received" DECIMAL(14,2),

    CONSTRAINT "down_payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "90_percent_payment_received" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "payment_received" TEXT,

    CONSTRAINT "90_percent_payment_received_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "check_for_approval" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "approver" TEXT,

    CONSTRAINT "check_for_approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_cheque_docs" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "balance_amount" DECIMAL(14,2),
    "balance_received" DECIMAL(14,2),
    "central_cheque_no" TEXT,
    "state_cheque_no" TEXT,
    "agreement_confirmed" TEXT,

    CONSTRAINT "subsidy_cheque_docs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts_cash_receipt" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "receipt_status" TEXT,
    "receipt_no" TEXT,
    "amount_received" DECIMAL(14,2),
    "receipt_date" DATE,
    "signed_by" TEXT,

    CONSTRAINT "accounts_cash_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatch" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "dispatch_date" DATE,
    "material_list" TEXT,
    "dispatched_by" TEXT,
    "delivered_by" TEXT,

    CONSTRAINT "dispatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_dispatch" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "dispatch_date" DATE,
    "material_list" TEXT,
    "dispatched_by" TEXT,
    "delivered_by" TEXT,
    "tpwodl_reference" TEXT,

    CONSTRAINT "cash_dispatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assign_installer" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "installer_name" TEXT,
    "installer_type" TEXT NOT NULL DEFAULT 'installer',
    "assign_date" DATE,

    CONSTRAINT "assign_installer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "installation_pending" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "installation_date" DATE,
    "installer_name" TEXT,
    "installer_type" TEXT NOT NULL DEFAULT 'installer',

    CONSTRAINT "installation_pending_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_dcr" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "bill_no" TEXT,
    "dcr_no" TEXT,
    "document_date" DATE,

    CONSTRAINT "bill_dcr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_submission" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "application_no" TEXT,
    "submission_date" DATE,

    CONSTRAINT "portal_submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspection_filing" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "inspection_route" TEXT,
    "filed_date" DATE,
    "filed_by" TEXT,
    "route_lead_time" DECIMAL(8,2),

    CONSTRAINT "inspection_filing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "je_site_inspection" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "je_visit_date" DATE,
    "je_approval" TEXT,

    CONSTRAINT "je_site_inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plant_commissioning" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "configuration_date" DATE,
    "inverter_id" TEXT,
    "login_shared" TEXT,
    "plant_switched_on" TEXT,

    CONSTRAINT "plant_commissioning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_approval" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "portal_status" TEXT,
    "portal_approval_date" DATE,
    "reverification" TEXT,
    "duplicate_serial" TEXT,

    CONSTRAINT "portal_approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_30_percent_file" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "submitted_date" DATE,

    CONSTRAINT "final_30_percent_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_30_percent_received" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "amount" DECIMAL(14,2),
    "received_date" DATE,

    CONSTRAINT "final_30_percent_received_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_redeem" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "redeem_date" DATE,
    "subsidy_reference" TEXT,

    CONSTRAINT "subsidy_redeem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_disbursal" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "central_disbursal_date" DATE,
    "state_disbursal_date" DATE,

    CONSTRAINT "subsidy_disbursal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cheque_deposit" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "central_deposit_date" DATE,
    "state_deposit_date" DATE,
    "cheque_status" TEXT,

    CONSTRAINT "cheque_deposit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "balance_clearance" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "total_amount" DECIMAL(14,2),
    "discount" DECIMAL(14,2),
    "amount_received" DECIMAL(14,2),
    "remaining_balance" DECIMAL(14,2),
    "clearance_date" DATE,

    CONSTRAINT "balance_clearance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warranty_handover" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    "balance_status" TEXT,
    "balance_due" DECIMAL(14,2),
    "balance_recovered" DECIMAL(14,2),
    "warranty_type" TEXT,
    "tata_warranty_reference" TEXT,
    "panel_warranty_dcr" TEXT,
    "inverter_registration" TEXT,
    "warranty_date" DATE,
    "handover_kit_given" BOOLEAN,

    CONSTRAINT "warranty_handover_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "masters_type_value_key" ON "masters"("type", "value");

-- CreateIndex
CREATE UNIQUE INDEX "steps_slug_key" ON "steps"("slug");

-- CreateIndex
CREATE INDEX "leads_mobile_idx" ON "leads"("mobile");

-- CreateIndex
CREATE INDEX "leads_status_idx" ON "leads"("status");

-- CreateIndex
CREATE INDEX "leads_bp_sc_number_idx" ON "leads"("bp_sc_number");

-- CreateIndex
CREATE INDEX "call_tracker_lead_id_idx" ON "call_tracker"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "quotation_lead_id_revision_key" ON "quotation"("lead_id", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "cases_lead_id_key" ON "cases"("lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "cases_bp_sc_number_key" ON "cases"("bp_sc_number");

-- CreateIndex
CREATE INDEX "cases_stage_idx" ON "cases"("stage");

-- CreateIndex
CREATE INDEX "case_steps_step_key_actual_date_planned_date_idx" ON "case_steps"("step_key", "actual_date", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "case_steps_case_id_step_key_attempt_key" ON "case_steps"("case_id", "step_key", "attempt");

-- CreateIndex
CREATE INDEX "attachments_lead_id_idx" ON "attachments"("lead_id");

-- CreateIndex
CREATE INDEX "attachments_case_id_idx" ON "attachments"("case_id");

-- CreateIndex
CREATE INDEX "attachments_case_step_id_idx" ON "attachments"("case_step_id");

-- CreateIndex
CREATE INDEX "attachments_quotation_id_idx" ON "attachments"("quotation_id");

-- CreateIndex
CREATE INDEX "attachments_issue_id_idx" ON "attachments"("issue_id");

-- CreateIndex
CREATE INDEX "audit_log_table_name_record_id_idx" ON "audit_log"("table_name", "record_id");

-- CreateIndex
CREATE INDEX "audit_log_changed_at_idx" ON "audit_log"("changed_at");

-- CreateIndex
CREATE INDEX "issues_case_id_status_idx" ON "issues"("case_id", "status");

-- CreateIndex
CREATE INDEX "assign_work_assigned_to_id_seen_at_idx" ON "assign_work"("assigned_to_id", "seen_at");

-- CreateIndex
CREATE UNIQUE INDEX "document_receive_case_step_id_key" ON "document_receive"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "document_verification_case_step_id_key" ON "document_verification"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "login_pmsg_case_step_id_key" ON "login_pmsg"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "name_correction_case_step_id_key" ON "name_correction"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "owner_change_case_step_id_key" ON "owner_change"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "make_agreement_case_step_id_key" ON "make_agreement"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "survey_list_case_step_id_key" ON "survey_list"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_work_start_case_step_id_key" ON "payment_work_start"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "jansamarth_case_step_id_key" ON "jansamarth"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_file_ready_case_step_id_key" ON "bank_file_ready"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "phs_loan_decision_case_step_id_key" ON "phs_loan_decision"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_70_percent_case_step_id_key" ON "bank_70_percent"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "down_payment_case_step_id_key" ON "down_payment"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "90_percent_payment_received_case_step_id_key" ON "90_percent_payment_received"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "check_for_approval_case_step_id_key" ON "check_for_approval"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_cheque_docs_case_step_id_key" ON "subsidy_cheque_docs"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_cash_receipt_case_step_id_key" ON "accounts_cash_receipt"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_case_step_id_key" ON "dispatch"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "cash_dispatch_case_step_id_key" ON "cash_dispatch"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "assign_installer_case_step_id_key" ON "assign_installer"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "installation_pending_case_step_id_key" ON "installation_pending"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "bill_dcr_case_step_id_key" ON "bill_dcr"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "portal_submission_case_step_id_key" ON "portal_submission"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "inspection_filing_case_step_id_key" ON "inspection_filing"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "je_site_inspection_case_step_id_key" ON "je_site_inspection"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "plant_commissioning_case_step_id_key" ON "plant_commissioning"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "portal_approval_case_step_id_key" ON "portal_approval"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "final_30_percent_file_case_step_id_key" ON "final_30_percent_file"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "final_30_percent_received_case_step_id_key" ON "final_30_percent_received"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_redeem_case_step_id_key" ON "subsidy_redeem"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_disbursal_case_step_id_key" ON "subsidy_disbursal"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "cheque_deposit_case_step_id_key" ON "cheque_deposit"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "balance_clearance_case_step_id_key" ON "balance_clearance"("case_step_id");

-- CreateIndex
CREATE UNIQUE INDEX "warranty_handover_case_step_id_key" ON "warranty_handover"("case_step_id");

-- AddForeignKey
ALTER TABLE "page_default_assignees" ADD CONSTRAINT "page_default_assignees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_branch_type_branch_fkey" FOREIGN KEY ("branch_type", "branch") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_dealer_type_dealer_fkey" FOREIGN KEY ("dealer_type", "dealer") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_liaisoning_type_liaisoning_fkey" FOREIGN KEY ("liaisoning_type", "liaisoning") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_route_type_route_fkey" FOREIGN KEY ("route_type", "route") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_tracker" ADD CONSTRAINT "call_tracker_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotation" ADD CONSTRAINT "quotation_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_branch_type_branch_fkey" FOREIGN KEY ("branch_type", "branch") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_dealer_type_dealer_fkey" FOREIGN KEY ("dealer_type", "dealer") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_liaisoning_type_liaisoning_fkey" FOREIGN KEY ("liaisoning_type", "liaisoning") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_route_type_route_fkey" FOREIGN KEY ("route_type", "route") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_stage_fkey" FOREIGN KEY ("stage") REFERENCES "steps"("step_key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_steps" ADD CONSTRAINT "case_steps_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_steps" ADD CONSTRAINT "case_steps_step_key_fkey" FOREIGN KEY ("step_key") REFERENCES "steps"("step_key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_steps" ADD CONSTRAINT "case_steps_hold_code_fkey" FOREIGN KEY ("hold_code") REFERENCES "hold_codes"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "quotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_details_sent" ADD CONSTRAINT "payment_details_sent_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_from_step_fkey" FOREIGN KEY ("from_step") REFERENCES "steps"("step_key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_receive" ADD CONSTRAINT "document_receive_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_verification" ADD CONSTRAINT "document_verification_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_pmsg" ADD CONSTRAINT "login_pmsg_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "name_correction" ADD CONSTRAINT "name_correction_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_change" ADD CONSTRAINT "owner_change_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "make_agreement" ADD CONSTRAINT "make_agreement_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_list" ADD CONSTRAINT "survey_list_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_work_start" ADD CONSTRAINT "payment_work_start_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jansamarth" ADD CONSTRAINT "jansamarth_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_file_ready" ADD CONSTRAINT "bank_file_ready_responsible_person_type_responsible_person_fkey" FOREIGN KEY ("responsible_person_type", "responsible_person") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_file_ready" ADD CONSTRAINT "bank_file_ready_bank_route_type_bank_route_fkey" FOREIGN KEY ("bank_route_type", "bank_route") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_file_ready" ADD CONSTRAINT "bank_file_ready_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phs_loan_decision" ADD CONSTRAINT "phs_loan_decision_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_70_percent" ADD CONSTRAINT "bank_70_percent_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "down_payment" ADD CONSTRAINT "down_payment_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "90_percent_payment_received" ADD CONSTRAINT "90_percent_payment_received_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_for_approval" ADD CONSTRAINT "check_for_approval_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_cheque_docs" ADD CONSTRAINT "subsidy_cheque_docs_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts_cash_receipt" ADD CONSTRAINT "accounts_cash_receipt_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_dispatch" ADD CONSTRAINT "cash_dispatch_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_installer" ADD CONSTRAINT "assign_installer_installer_type_installer_name_fkey" FOREIGN KEY ("installer_type", "installer_name") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_installer" ADD CONSTRAINT "assign_installer_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "installation_pending" ADD CONSTRAINT "installation_pending_installer_type_installer_name_fkey" FOREIGN KEY ("installer_type", "installer_name") REFERENCES "masters"("type", "value") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "installation_pending" ADD CONSTRAINT "installation_pending_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_dcr" ADD CONSTRAINT "bill_dcr_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_submission" ADD CONSTRAINT "portal_submission_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_filing" ADD CONSTRAINT "inspection_filing_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "je_site_inspection" ADD CONSTRAINT "je_site_inspection_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plant_commissioning" ADD CONSTRAINT "plant_commissioning_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_approval" ADD CONSTRAINT "portal_approval_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_30_percent_file" ADD CONSTRAINT "final_30_percent_file_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_30_percent_received" ADD CONSTRAINT "final_30_percent_received_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_redeem" ADD CONSTRAINT "subsidy_redeem_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_disbursal" ADD CONSTRAINT "subsidy_disbursal_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheque_deposit" ADD CONSTRAINT "cheque_deposit_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_clearance" ADD CONSTRAINT "balance_clearance_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_handover" ADD CONSTRAINT "warranty_handover_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ======================================================== data
-- masters (+ values already used by dropdown fields but missing from the list)
INSERT INTO masters (id, type, value, sort_order, active) SELECT id, type, value, sort_order, true FROM legacy.masters;
SELECT setval(pg_get_serial_sequence('public.masters', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM masters), false);
INSERT INTO masters (type, value, sort_order)
SELECT u.type, u.value, 1000 FROM (
  SELECT 'branch' type, branch value FROM legacy.leads UNION SELECT 'dealer', dealer FROM legacy.leads UNION SELECT 'liaisoning', liaisoning FROM legacy.leads UNION SELECT 'route', route FROM legacy.leads
  UNION SELECT 'branch', branch FROM legacy.cases UNION SELECT 'dealer', dealer FROM legacy.cases UNION SELECT 'liaisoning', liaisoning FROM legacy.cases UNION SELECT 'route', route FROM legacy.cases
  UNION SELECT 'responsiblePerson', responsible_person FROM legacy.bank_file_ready UNION SELECT 'route', bank_route FROM legacy.bank_file_ready
  UNION SELECT 'installer', installer_name FROM legacy.assign_installer UNION SELECT 'installer', installer_name FROM legacy.installation_pending
) u WHERE coalesce(u.value, '') <> '' AND NOT EXISTS (SELECT 1 FROM legacy.masters m WHERE m.type = u.type AND m.value = u.value);
SELECT setval(pg_get_serial_sequence('public.masters', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM masters), false);

INSERT INTO users (id, username, name, role, active, pages, password_hash, created_at)
SELECT id, username, name, role::text::"Role", active, pages, password_hash, created_at FROM legacy.users;
INSERT INTO page_default_assignees (page_slug, user_id) SELECT page_slug, user_id FROM legacy.page_default_assignees;

INSERT INTO steps (step_key, slug, label, group_name, sort_order, tat_days, can_hold) VALUES
  ('documentReceive', 'document-receive', 'Document Receive', 'PROCESS STEPS', 1, 0, true),
  ('nameCheck', 'name-check', 'Document Verification', 'PROCESS STEPS', 2, 0, true),
  ('login', 'login-pmsg', 'Login PMSG', 'PROCESS STEPS', 3, 0, true),
  ('nameCorrection', 'name-correction', 'Name Correction', 'PROCESS STEPS', 4, 0, false),
  ('ownerChange', 'owner-change', 'Owner Change', 'PROCESS STEPS', 5, 0, false),
  ('agreementUpload', 'agreement-upload', 'Make Agreement', 'PROCESS STEPS', 6, 0, false),
  ('siteSurvey', 'site-survey', 'Survey List', 'PROCESS STEPS', 7, 0, false),
  ('paymentWorkStart', 'payment-work-start', 'Payment Work Start', 'PROCESS STEPS', 8, 0, false),
  ('janSamarth', 'jansamarth', 'JanSamarth', 'LOAN PROCESS', 9, 0, false),
  ('bankFileReady', 'bank-file-ready', 'Bank File Ready', 'LOAN PROCESS', 10, 0, false),
  ('fileSubmission', 'file-submission', 'File Submission in Bank', 'LOAN PROCESS', 11, 0, false),
  ('loanIssue', 'loan-issue-resolution', 'PHS / Loan Decision', 'LOAN PROCESS', 12, 0, true),
  ('firstInstallment', 'first-installment', 'Bank 70%', 'LOAN PROCESS', 13, 0, false),
  ('receiveDp', 'receive-dp', 'Down Payment', 'LOAN PROCESS', 14, 0, false),
  ('dispatch', 'dispatch', 'Dispatch', 'LOAN PROCESS', 15, 0, false),
  ('cashAskPayment', 'cash-ask-payment', 'Ask 90% Payment', 'CASH PROCESS', 16, 0, false),
  ('cashPaymentReceived', 'cash-payment-received', '90% Payment Received?', 'CASH PROCESS', 17, 0, false),
  ('cashApproval', 'cash-approval', 'Check for Approval', 'CASH PROCESS', 18, 0, false),
  ('subsidyChequeReady', 'subsidy-cheque-ready', 'Subsidy Cheque Docs', 'PAYMENT GATE', 19, 0, false),
  ('cashReceipt', 'cash-receipt', 'Accounts Cash Receipt', 'PAYMENT GATE', 20, 0, true),
  ('cashDispatch', 'cash-dispatch', 'Cash Dispatch', 'PAYMENT GATE', 21, 0, false),
  ('assignInstaller', 'assign-installer', 'Assign Installer', 'INSTALLATION', 22, 0, false),
  ('installationComplete', 'installation-complete', 'Installation Pending', 'INSTALLATION', 23, 0, false),
  ('billDcr', 'bill-dcr', 'Bill & DCR', 'INSTALLATION', 24, 0, false),
  ('portalInstallation', 'portal-installation', 'Portal Submission', 'INSTALLATION', 25, 0, false),
  ('inspectionFile', 'submit-inspection-file', 'Inspection Filing', 'INSTALLATION', 26, 0, false),
  ('meterInspection', 'meter-install-inspection', 'Meter Installation', 'INSTALLATION', 27, 0, false),
  ('jeInspection', 'je-inspection', 'JE Site Inspection', 'INSTALLATION', 28, 0, true),
  ('generationWifi', 'generation-wifi', 'Plant Commissioning', 'INSTALLATION', 29, 0, false),
  ('portalInspectionApproval', 'portal-inspection-approval', 'Portal Approval', 'INSTALLATION', 30, 0, true),
  ('tariffCheck', 'tariff-code-check', 'Tariff Code Check', 'INSTALLATION', 31, 0, false),
  ('finalBankFile', 'final-bank-file', 'Final 30% File', 'CLOSURE', 32, 0, false),
  ('finalBankPayment', 'final-bank-payment', 'Final 30% Received', 'CLOSURE', 33, 0, false),
  ('subsidyRedeem', 'subsidy-redeem', 'Subsidy Redeem', 'CLOSURE', 34, 0, false),
  ('subsidyDisbursal', 'subsidy-disbursal', 'Subsidy Disbursal', 'CLOSURE', 35, 0, false),
  ('chequeDeposit', 'cheque-deposit', 'Cheque Deposit', 'CLOSURE', 36, 0, false),
  ('balanceClearance', 'balance-clearance', 'Balance Clearance', 'CLOSURE', 37, 0, true),
  ('warranty', 'warranty', 'Warranty & Handover', 'CLOSURE', 38, 0, true),
  ('done', 'completed', 'Completed', 'CLOSURE', 999, 0, false);

INSERT INTO hold_codes (code, reason) VALUES
  ('H01', 'Lead lost'),
  ('H02', 'Consumer already registered with another vendor'),
  ('H03', 'Call not connecting or OTP not shared'),
  ('H04', 'Owner change needed'),
  ('H05', 'Name spelling mismatch'),
  ('H06', 'No PAN card'),
  ('H07', 'Loan not possible in passbook bank / bank not listed'),
  ('H08', 'Loan rejected, curable'),
  ('H09', 'Loan rejected, final'),
  ('H10', 'Down payment pending'),
  ('H11', 'Cash case below 90%'),
  ('H12', 'Subsidy cheque, agreement or balance missing'),
  ('H13', 'DCR on hold, cash below 90%'),
  ('H14', 'No smart meter at site (CG)'),
  ('H15', 'TPWODL on hold (OD)'),
  ('H16', 'Reverification required'),
  ('H17', 'Duplicate serial number'),
  ('H18', 'Subsidy request returned'),
  ('H19', 'Subsidy cheque bounced (OD)'),
  ('H20', 'Customer complaint, any stage'),
  ('H21', 'Dispatch without cash or down payment'),
  ('H22', 'Balance pending at closure');

-- leads
INSERT INTO leads (id, timestamp, planned_date, actual_date, status, lead_stage, lost_reason, created_by, updated_by, updated_at, converted_case_id, converted_at,
  customer_name, mobile, email, address, village, state, latitude, longitude, location_accuracy, location_captured_at, bp_sc_number, source, agent, monthly_bill,
  kw_wanted, product_interested, pricing, payment_mode, temperature, outcome, visit_by, quotation_reference, remark, commission, deal_amount, branch, dealer,
  liaisoning, route, product_code, brand, doc_aadhaar, doc_pan, doc_passbook, doc_bill, doc_terrace_photo, extra)
SELECT id, timestamp, planned_date, actual_date, status, lead_stage, lost_reason, created_by, updated_by, updated_at, converted_case_id, converted_at,
  customer_name, mobile, email, address, village, state, latitude, longitude, location_accuracy, location_captured_at, bp_sc_number, source, agent, monthly_bill,
  kw_wanted, product_interested, pricing, payment_mode, temperature, outcome, visit_by, quotation_reference, remark, commission, deal_amount, nullif(branch, ''), nullif(dealer, ''),
  nullif(liaisoning, ''), nullif(route, ''), product_code, brand, doc_aadhaar, doc_pan, doc_passbook, doc_bill, doc_terrace_photo, extra
FROM legacy.leads;
INSERT INTO attachments (lead_id, kind, position, path, name, mime_type, created_at)
SELECT x.id, 'locationPhoto', 0, x.location_photo->>'url', coalesce(x.location_photo->>'name', ''), coalesce(x.location_photo->>'type', ''), x.timestamp
FROM legacy.leads x WHERE jsonb_typeof(x.location_photo) = 'object' AND x.location_photo->>'url' IS NOT NULL;
INSERT INTO attachments (lead_id, kind, position, path, name, mime_type, created_at)
SELECT x.id, 'ownershipDocument', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), x.timestamp
FROM legacy.leads x, jsonb_array_elements(CASE WHEN jsonb_typeof(x.ownership_document) = 'array' THEN x.ownership_document ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO call_tracker SELECT * FROM legacy.call_tracker;
SELECT setval(pg_get_serial_sequence('public.call_tracker', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM call_tracker), false);

INSERT INTO quotation (id, lead_id, revision, timestamp, planned_date, actual_date, status, reference, number, revision_reason, sent_by, channel, entity, system_type,
  dcr_type, grid_type, kw_wanted, price, central_subsidy, state_subsidy, subsidy, panel_count, panel_wp, panel_brand, inverter, meter, included, prepared_by,
  prepared_by_role, payment_mode, product_code, validity_days, notes, terms, proposal, extra)
SELECT id, lead_id, revision, timestamp, planned_date, actual_date, status, reference, number, revision_reason, sent_by, channel, entity, system_type,
  dcr_type, grid_type, kw_wanted, price, central_subsidy, state_subsidy, subsidy, panel_count, panel_wp, panel_brand, inverter, meter, included, prepared_by,
  prepared_by_role, payment_mode, product_code, validity_days, notes, terms, proposal, extra
FROM legacy.quotation;
SELECT setval(pg_get_serial_sequence('public.quotation', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM quotation), false);
INSERT INTO attachments (lead_id, quotation_id, kind, position, path, name, mime_type, created_at)
SELECT x.lead_id, x.id, 'files', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), x.timestamp
FROM legacy.quotation x, jsonb_array_elements(CASE WHEN jsonb_typeof(x.files) = 'array' THEN x.files ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- cases
INSERT INTO cases (id, lead_id, timestamp, updated_at, workflow_version, stage, bp_sc_number, customer_name, mobile, email, address, village, state, latitude, longitude,
  location_accuracy, location_captured_at, lead_source, lead_date, field_staff, commission, deal_amount, kw_wanted, central_subsidy, state_subsidy,
  preferred_payment_mode, branch, dealer, liaisoning, route, product_code, brand, extra)
SELECT id, lead_id, timestamp, updated_at, workflow_version, stage, bp_sc_number, customer_name, mobile, email, address, village, coalesce(nullif(state, ''), 'Chhattisgarh'),
  latitude, longitude, location_accuracy, location_captured_at, lead_source, lead_date, field_staff, commission, deal_amount, kw_wanted, central_subsidy, state_subsidy,
  preferred_payment_mode, nullif(branch, ''), nullif(dealer, ''), nullif(liaisoning, ''), nullif(route, ''), product_code, brand, extra
FROM legacy.cases;
INSERT INTO attachments (case_id, kind, position, path, name, mime_type, created_at)
SELECT x.id, 'ownershipDocument', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), x.timestamp
FROM legacy.cases x, jsonb_array_elements(CASE WHEN jsonb_typeof(x.ownership_document) = 'array' THEN x.ownership_document ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO payment_details_sent SELECT * FROM legacy.payment_details_sent;
SELECT setval(pg_get_serial_sequence('public.payment_details_sent', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM payment_details_sent), false);
INSERT INTO issues (id, case_id, from_step, issue_type, details, status, reported_by, reported_at, resolved_at, resolved_by, from_label)
SELECT id, case_id, from_step, issue_type, details, status, reported_by, reported_at, resolved_at, resolved_by, from_label FROM legacy.issues;
SELECT setval(pg_get_serial_sequence('public.issues', 'id'), (SELECT coalesce(max(id), 0) + 1 FROM issues), false);
INSERT INTO attachments (case_id, issue_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, x.id, 'files', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), x.reported_at
FROM legacy.issues x, jsonb_array_elements(CASE WHEN jsonb_typeof(x.files) = 'array' THEN x.files ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;
INSERT INTO assign_work SELECT * FROM legacy.assign_work;

-- document_receive (documentReceive)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'documentReceive', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."document_receive" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'documentReceive', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'documentReceive'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'documentReceive'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."document_receive" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "document_receive" (case_step_id, "received_through", "received_date", "system_type", "payment_mode", "system_size_kw", "system_price", "central_subsidy", "state_subsidy", "product_code", "panel", "brand", "aadhaar_name", "aadhaar_matched", "aadhaar_status", "pan_name", "pan_matched", "pan_status", "passbook_name", "passbook_matched", "passbook_status", "bill_name", "bill_matched", "bill_status", "correction_type", "correction_reason", "verification_result")
SELECT cs.id, x."received_through", x."received_date", x."system_type", x."payment_mode", x."system_size_kw", x."system_price", x."central_subsidy", x."state_subsidy", x."product_code", x."panel", x."brand", x."aadhaar_name", x."aadhaar_matched", x."aadhaar_status", x."pan_name", x."pan_matched", x."pan_status", x."passbook_name", x."passbook_matched", x."passbook_status", x."bill_name", x."bill_matched", x."bill_status", x."correction_type", x."correction_reason", x."verification_result" FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'aadhaarFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."aadhaar_files") = 'array' THEN x."aadhaar_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'panFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."pan_files") = 'array' THEN x."pan_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'passbookFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."passbook_files") = 'array' THEN x."passbook_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'billFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."bill_files") = 'array' THEN x."bill_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'terracePhotoFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."document_receive" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'documentReceive' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."terrace_photo_files") = 'array' THEN x."terrace_photo_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- document_verification (nameCheck)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'nameCheck', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."document_verification" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'nameCheck', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'nameCheck'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'nameCheck'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."document_verification" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "document_verification" (case_step_id, "aadhaar_verified", "pan_verified", "passbook_verified", "bill_verified")
SELECT cs.id, x."aadhaar_verified", x."pan_verified", x."passbook_verified", x."bill_verified" FROM legacy."document_verification" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'nameCheck' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- login_pmsg (login)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'login', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  x.retry_date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."login_pmsg" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'login', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'login'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'login'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.retry_date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."login_pmsg" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "login_pmsg" (case_step_id, "login_check", "application_no", "route")
SELECT cs.id, x."login_check", x."application_no", x."route" FROM legacy."login_pmsg" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'login' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- name_correction (nameCorrection)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'nameCorrection', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."name_correction" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'nameCorrection', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'nameCorrection'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'nameCorrection'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."name_correction" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "name_correction" (case_step_id, "corrected_name")
SELECT cs.id, x."corrected_name" FROM legacy."name_correction" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'nameCorrection' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'correctionFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."name_correction" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'nameCorrection' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."correction_files") = 'array' THEN x."correction_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- owner_change (ownerChange)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'ownerChange', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."owner_change" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'ownerChange', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'ownerChange'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'ownerChange'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."owner_change" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "owner_change" (case_step_id, "new_owner_name")
SELECT cs.id, x."new_owner_name" FROM legacy."owner_change" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'ownerChange' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'ownerFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."owner_change" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'ownerChange' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."owner_files") = 'array' THEN x."owner_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- make_agreement (agreementUpload)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'agreementUpload', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."make_agreement" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'agreementUpload', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'agreementUpload'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'agreementUpload'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."make_agreement" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "make_agreement" (case_step_id, "agreement_date", "stamp_amount")
SELECT cs.id, x."agreement_date", x."stamp_amount" FROM legacy."make_agreement" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'agreementUpload' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'agreementFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."make_agreement" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'agreementUpload' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."agreement_files") = 'array' THEN x."agreement_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- survey_list (siteSurvey)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'siteSurvey', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."survey_list" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'siteSurvey', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'siteSurvey'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'siteSurvey'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."survey_list" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "survey_list" (case_step_id, "survey_date", "surveyor_name", "smart_meter_present", "material_needed", "phase_type", "connection_category", "meter_type", "roof_type", "mounting_type", "structure_size", "roof_orientation", "roof_condition", "roof_age", "usable_area", "shading", "access_details", "materials_available", "panel_inverter_distance", "inverter_db_distance", "earthing_distance", "ventilation", "wifi_lan", "vehicle_access", "ladder_needed", "storage_available", "obstacles", "installation_date", "photos_taken", "surveyor_remarks")
SELECT cs.id, x."survey_date", x."surveyor_name", x."smart_meter_present", x."material_needed", x."phase_type", x."connection_category", x."meter_type", x."roof_type", x."mounting_type", x."structure_size", x."roof_orientation", x."roof_condition", x."roof_age", x."usable_area", x."shading", x."access_details", x."materials_available", x."panel_inverter_distance", x."inverter_db_distance", x."earthing_distance", x."ventilation", x."wifi_lan", x."vehicle_access", x."ladder_needed", x."storage_available", x."obstacles", x."installation_date", x."photos_taken", x."surveyor_remarks" FROM legacy."survey_list" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'siteSurvey' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'photoFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."survey_list" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'siteSurvey' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."photo_files") = 'array' THEN x."photo_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- payment_work_start (paymentWorkStart)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'paymentWorkStart', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."payment_work_start" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'paymentWorkStart', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'paymentWorkStart'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'paymentWorkStart'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."payment_work_start" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "payment_work_start" (case_step_id, "payment_mode", "corridor")
SELECT cs.id, x."payment_mode", x."corridor" FROM legacy."payment_work_start" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'paymentWorkStart' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- jansamarth (janSamarth)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'janSamarth', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."jansamarth" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'janSamarth', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'janSamarth'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'janSamarth'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."jansamarth" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "jansamarth" (case_step_id, "approval_date")
SELECT cs.id, x."approval_date" FROM legacy."jansamarth" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'janSamarth' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'bankFileFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."jansamarth" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'janSamarth' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."bank_file_files") = 'array' THEN x."bank_file_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- bank_file_ready (bankFileReady)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'bankFileReady', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."bank_file_ready" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'bankFileReady', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'bankFileReady'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'bankFileReady'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."bank_file_ready" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "bank_file_ready" (case_step_id, "bank", "bank_branch", "bank_quotation", "responsible_person", "bank_route", "bank_office")
SELECT cs.id, x."bank", x."bank_branch", x."bank_quotation", nullif(x."responsible_person", ''), nullif(x."bank_route", ''), x."bank_office" FROM legacy."bank_file_ready" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'bankFileReady' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- file_submission_in_bank (fileSubmission)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'fileSubmission', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."file_submission_in_bank" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'fileSubmission', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'fileSubmission'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'fileSubmission'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."file_submission_in_bank" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'submissionFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."file_submission_in_bank" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'fileSubmission' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."submission_files") = 'array' THEN x."submission_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- phs_loan_decision (loanIssue)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'loanIssue', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."phs_loan_decision" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'loanIssue', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'loanIssue'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'loanIssue'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."phs_loan_decision" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "phs_loan_decision" (case_step_id, "loan_decision", "sanctioned_amount", "rejection_reason")
SELECT cs.id, x."loan_decision", x."sanctioned_amount", x."rejection_reason" FROM legacy."phs_loan_decision" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'loanIssue' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- bank_70_percent (firstInstallment)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'firstInstallment', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."bank_70_percent" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'firstInstallment', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'firstInstallment'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'firstInstallment'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."bank_70_percent" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "bank_70_percent" (case_step_id, "amount_received")
SELECT cs.id, x."amount_received" FROM legacy."bank_70_percent" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'firstInstallment' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- down_payment (receiveDp)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'receiveDp', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."down_payment" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'receiveDp', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'receiveDp'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'receiveDp'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."down_payment" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "down_payment" (case_step_id, "amount_received")
SELECT cs.id, x."amount_received" FROM legacy."down_payment" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'receiveDp' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- ask_90_percent_payment (cashAskPayment)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashAskPayment', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."ask_90_percent_payment" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashAskPayment', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'cashAskPayment'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'cashAskPayment'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."ask_90_percent_payment" x JOIN legacy.cases c ON c.id = x.case_id;

-- 90_percent_payment_received (cashPaymentReceived)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashPaymentReceived', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."90_percent_payment_received" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashPaymentReceived', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'cashPaymentReceived'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'cashPaymentReceived'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."90_percent_payment_received" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "90_percent_payment_received" (case_step_id, "payment_received")
SELECT cs.id, x."payment_received" FROM legacy."90_percent_payment_received" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashPaymentReceived' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- check_for_approval (cashApproval)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashApproval', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."check_for_approval" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashApproval', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'cashApproval'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'cashApproval'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."check_for_approval" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "check_for_approval" (case_step_id, "approver")
SELECT cs.id, x."approver" FROM legacy."check_for_approval" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashApproval' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'approvalFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."check_for_approval" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashApproval' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."approval_files") = 'array' THEN x."approval_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- subsidy_cheque_docs (subsidyChequeReady)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyChequeReady', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."subsidy_cheque_docs" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyChequeReady', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'subsidyChequeReady'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'subsidyChequeReady'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."subsidy_cheque_docs" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "subsidy_cheque_docs" (case_step_id, "balance_amount", "balance_received", "central_cheque_no", "state_cheque_no", "agreement_confirmed")
SELECT cs.id, x."balance_amount", x."balance_received", x."central_cheque_no", x."state_cheque_no", x."agreement_confirmed" FROM legacy."subsidy_cheque_docs" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'subsidyChequeReady' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- accounts_cash_receipt (cashReceipt)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashReceipt', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."accounts_cash_receipt" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashReceipt', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'cashReceipt'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'cashReceipt'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."accounts_cash_receipt" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "accounts_cash_receipt" (case_step_id, "receipt_status", "receipt_no", "amount_received", "receipt_date", "signed_by")
SELECT cs.id, x."receipt_status", x."receipt_no", x."amount_received", x."receipt_date", x."signed_by" FROM legacy."accounts_cash_receipt" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashReceipt' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'receiptFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."accounts_cash_receipt" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashReceipt' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."receipt_files") = 'array' THEN x."receipt_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'invoiceFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."accounts_cash_receipt" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashReceipt' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."invoice_files") = 'array' THEN x."invoice_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- dispatch (dispatch)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'dispatch', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."dispatch" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'dispatch', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'dispatch'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'dispatch'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."dispatch" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "dispatch" (case_step_id, "dispatch_date", "material_list", "dispatched_by", "delivered_by")
SELECT cs.id, x."dispatch_date", x."material_list", x."dispatched_by", x."delivered_by" FROM legacy."dispatch" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'dispatch' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- cash_dispatch (cashDispatch)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashDispatch', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."cash_dispatch" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'cashDispatch', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'cashDispatch'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'cashDispatch'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."cash_dispatch" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "cash_dispatch" (case_step_id, "dispatch_date", "material_list", "dispatched_by", "delivered_by", "tpwodl_reference")
SELECT cs.id, x."dispatch_date", x."material_list", x."dispatched_by", x."delivered_by", x."tpwodl_reference" FROM legacy."cash_dispatch" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'cashDispatch' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- assign_installer (assignInstaller)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'assignInstaller', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."assign_installer" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'assignInstaller', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'assignInstaller'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'assignInstaller'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."assign_installer" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "assign_installer" (case_step_id, "installer_name", "assign_date")
SELECT cs.id, nullif(x."installer_name", ''), x."assign_date" FROM legacy."assign_installer" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'assignInstaller' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- installation_pending (installationComplete)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'installationComplete', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."installation_pending" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'installationComplete', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'installationComplete'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'installationComplete'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."installation_pending" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "installation_pending" (case_step_id, "installation_date", "installer_name")
SELECT cs.id, x."installation_date", nullif(x."installer_name", '') FROM legacy."installation_pending" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'installationComplete' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'panelSerialFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."installation_pending" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'installationComplete' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."panel_serial_files") = 'array' THEN x."panel_serial_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'inverterSerialFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."installation_pending" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'installationComplete' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."inverter_serial_files") = 'array' THEN x."inverter_serial_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'plantGeotagFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."installation_pending" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'installationComplete' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."plant_geotag_files") = 'array' THEN x."plant_geotag_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- bill_dcr (billDcr)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'billDcr', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."bill_dcr" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'billDcr', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'billDcr'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'billDcr'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."bill_dcr" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "bill_dcr" (case_step_id, "bill_no", "dcr_no", "document_date")
SELECT cs.id, x."bill_no", x."dcr_no", x."document_date" FROM legacy."bill_dcr" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'billDcr' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'invoiceFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."bill_dcr" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'billDcr' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."invoice_files") = 'array' THEN x."invoice_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'dcrFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."bill_dcr" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'billDcr' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."dcr_files") = 'array' THEN x."dcr_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'workCompletionFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."bill_dcr" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'billDcr' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."work_completion_files") = 'array' THEN x."work_completion_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- portal_submission (portalInstallation)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'portalInstallation', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."portal_submission" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'portalInstallation', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'portalInstallation'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'portalInstallation'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."portal_submission" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "portal_submission" (case_step_id, "application_no", "submission_date")
SELECT cs.id, x."application_no", x."submission_date" FROM legacy."portal_submission" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'portalInstallation' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- inspection_filing (inspectionFile)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'inspectionFile', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."inspection_filing" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'inspectionFile', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'inspectionFile'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'inspectionFile'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."inspection_filing" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "inspection_filing" (case_step_id, "inspection_route", "filed_date", "filed_by", "route_lead_time")
SELECT cs.id, x."inspection_route", x."filed_date", x."filed_by", x."route_lead_time" FROM legacy."inspection_filing" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'inspectionFile' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'inspectionFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."inspection_filing" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'inspectionFile' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."inspection_files") = 'array' THEN x."inspection_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- meter_installation (meterInspection)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'meterInspection', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."meter_installation" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'meterInspection', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'meterInspection'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'meterInspection'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."meter_installation" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'meterImages', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."meter_installation" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'meterInspection' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."meter_images") = 'array' THEN x."meter_images" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'meterGeotagFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."meter_installation" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'meterInspection' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."meter_geotag_files") = 'array' THEN x."meter_geotag_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- je_site_inspection (jeInspection)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'jeInspection', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."je_site_inspection" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'jeInspection', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'jeInspection'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'jeInspection'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."je_site_inspection" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "je_site_inspection" (case_step_id, "je_visit_date", "je_approval")
SELECT cs.id, x."je_visit_date", x."je_approval" FROM legacy."je_site_inspection" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'jeInspection' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- plant_commissioning (generationWifi)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'generationWifi', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."plant_commissioning" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'generationWifi', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'generationWifi'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'generationWifi'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."plant_commissioning" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "plant_commissioning" (case_step_id, "configuration_date", "inverter_id", "login_shared", "plant_switched_on")
SELECT cs.id, x."configuration_date", x."inverter_id", x."login_shared", x."plant_switched_on" FROM legacy."plant_commissioning" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'generationWifi' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- portal_approval (portalInspectionApproval)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'portalInspectionApproval', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."portal_approval" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'portalInspectionApproval', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'portalInspectionApproval'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'portalInspectionApproval'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."portal_approval" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "portal_approval" (case_step_id, "portal_status", "portal_approval_date", "reverification", "duplicate_serial")
SELECT cs.id, x."portal_status", x."portal_approval_date", x."reverification", x."duplicate_serial" FROM legacy."portal_approval" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'portalInspectionApproval' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- tariff_code_check (tariffCheck)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'tariffCheck', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."tariff_code_check" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'tariffCheck', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'tariffCheck'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'tariffCheck'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."tariff_code_check" x JOIN legacy.cases c ON c.id = x.case_id;

-- final_30_percent_file (finalBankFile)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'finalBankFile', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."final_30_percent_file" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'finalBankFile', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'finalBankFile'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'finalBankFile'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."final_30_percent_file" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "final_30_percent_file" (case_step_id, "submitted_date")
SELECT cs.id, x."submitted_date" FROM legacy."final_30_percent_file" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'finalBankFile' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

INSERT INTO attachments (case_id, case_step_id, kind, position, path, name, mime_type, created_at)
SELECT x.case_id, cs.id, 'finalBankFiles', (f.n - 1)::int, f.v->>'url', coalesce(f.v->>'name', ''), coalesce(f.v->>'type', ''), coalesce(cs.actual_date, cs.closed_at, cs.timestamp)
FROM legacy."final_30_percent_file" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'finalBankFile' AND cs.attempt = 1, jsonb_array_elements(CASE WHEN jsonb_typeof(x."final_bank_files") = 'array' THEN x."final_bank_files" ELSE '[]'::jsonb END) WITH ORDINALITY f(v, n) WHERE f.v->>'url' IS NOT NULL;

-- final_30_percent_received (finalBankPayment)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'finalBankPayment', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."final_30_percent_received" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'finalBankPayment', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'finalBankPayment'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'finalBankPayment'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."final_30_percent_received" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "final_30_percent_received" (case_step_id, "amount", "received_date")
SELECT cs.id, x."amount", x."received_date" FROM legacy."final_30_percent_received" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'finalBankPayment' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- subsidy_redeem (subsidyRedeem)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyRedeem', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."subsidy_redeem" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyRedeem', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'subsidyRedeem'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'subsidyRedeem'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."subsidy_redeem" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "subsidy_redeem" (case_step_id, "redeem_date", "subsidy_reference")
SELECT cs.id, x."redeem_date", x."subsidy_reference" FROM legacy."subsidy_redeem" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'subsidyRedeem' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- subsidy_disbursal (subsidyDisbursal)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyDisbursal', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."subsidy_disbursal" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'subsidyDisbursal', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'subsidyDisbursal'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'subsidyDisbursal'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."subsidy_disbursal" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "subsidy_disbursal" (case_step_id, "central_disbursal_date", "state_disbursal_date")
SELECT cs.id, x."central_disbursal_date", x."state_disbursal_date" FROM legacy."subsidy_disbursal" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'subsidyDisbursal' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- cheque_deposit (chequeDeposit)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'chequeDeposit', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."cheque_deposit" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'chequeDeposit', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND NULL::text IS NOT NULL AND c.stage <> 'chequeDeposit'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'chequeDeposit'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::text END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND NULL::text IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."cheque_deposit" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "cheque_deposit" (case_step_id, "central_deposit_date", "state_deposit_date", "cheque_status")
SELECT cs.id, x."central_deposit_date", x."state_deposit_date", x."cheque_status" FROM legacy."cheque_deposit" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'chequeDeposit' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- balance_clearance (balanceClearance)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'balanceClearance', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."balance_clearance" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'balanceClearance', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'balanceClearance'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'balanceClearance'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."balance_clearance" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "balance_clearance" (case_step_id, "total_amount", "discount", "amount_received", "remaining_balance", "clearance_date")
SELECT cs.id, x."total_amount", x."discount", x."amount_received", x."remaining_balance", x."clearance_date" FROM legacy."balance_clearance" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'balanceClearance' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- warranty_handover (warranty)
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'warranty', 1,
  CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz ELSE (x.extra->>'submittedAt')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN NULL ELSE (x.extra->>'submittedAt')::timestamptz END, CASE WHEN (x.extra ? 'previousHold') THEN (x.extra->'previousHold'->>'at')::timestamptz END,
  CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdCode' END, CASE WHEN (x.extra ? 'previousHold') THEN x.extra->'previousHold'->>'holdReason' END,
  NULL::date, x.work_status, x.remark, x.submitted_by, nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb)
FROM legacy."warranty_handover" x WHERE ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt'));
INSERT INTO case_steps (case_id, step_key, attempt, timestamp, planned_date, actual_date, closed_at, hold_code, hold_reason, retry_date, work_status, remark, submitted_by, extra)
SELECT x.case_id, 'warranty', CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN 2 ELSE 1 END, x.timestamp, x.planned_date, x.actual_date,
  CASE WHEN NOT ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) AND x.actual_date IS NULL AND x.hold_reason IS NOT NULL AND c.stage <> 'warranty'
       THEN coalesce((SELECT max(i.reported_at) FROM legacy.issues i WHERE i.case_id = x.case_id AND i.from_step = 'warranty'), x.timestamp) END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_code END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.hold_reason END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE NULL::date END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.work_status END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.remark END, CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE x.submitted_by END,
  CASE WHEN ((x.extra ? 'previousHold') OR (x.actual_date IS NULL AND x.submitted_by IS NOT NULL AND x.hold_reason IS NULL AND x.extra ? 'submittedAt')) THEN NULL ELSE nullif(coalesce(x.extra, '{}'::jsonb) - 'previousHold' - 'submittedAt', '{}'::jsonb) END
FROM legacy."warranty_handover" x JOIN legacy.cases c ON c.id = x.case_id;

INSERT INTO "warranty_handover" (case_step_id, "balance_status", "balance_due", "balance_recovered", "warranty_type", "tata_warranty_reference", "panel_warranty_dcr", "inverter_registration", "warranty_date", "handover_kit_given")
SELECT cs.id, x."balance_status", x."balance_due", x."balance_recovered", x."warranty_type", x."tata_warranty_reference", x."panel_warranty_dcr", x."inverter_registration", x."warranty_date", x."handover_kit_given" FROM legacy."warranty_handover" x JOIN case_steps cs ON cs.case_id = x.case_id AND cs.step_key = 'warranty' AND cs.attempt = 1 WHERE x.submitted_by IS NOT NULL;

-- ======================================================== CHECK constraints
-- Money, quantities and distances can never be negative (every numeric column except the map position).
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT table_name, column_name FROM information_schema.columns
           WHERE table_schema = 'public' AND data_type = 'numeric' AND column_name NOT IN ('latitude', 'longitude')
             AND table_name NOT IN ('_prisma_migrations') LOOP
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (%I >= 0)', r.table_name, left(r.table_name || '_' || r.column_name || '_nonneg', 63), r.column_name);
  END LOOP;
END $$;

ALTER TABLE leads
  ADD CONSTRAINT leads_status_chk CHECK (status IN ('open', 'lost', 'converted', 'quotation')),
  ADD CONSTRAINT leads_stage_chk CHECK (lead_stage IN ('new', 'contacted', 'quotation', 'documentsReady')),
  ADD CONSTRAINT leads_temperature_chk CHECK (temperature IN ('Interested', 'Not Interested', 'Follow up Required')),
  ADD CONSTRAINT leads_state_chk CHECK (state IN ('', 'Chhattisgarh', 'Odisha')),
  ADD CONSTRAINT leads_payment_mode_chk CHECK (payment_mode IN ('', 'Cash', 'Loan', 'Subsidy Cheque')),
  ADD CONSTRAINT leads_subsidy_cheque_odisha_chk CHECK (payment_mode <> 'Subsidy Cheque' OR state = 'Odisha'),
  ADD CONSTRAINT leads_pricing_chk CHECK (pricing IN ('', 'CL', 'ML')),
  ADD CONSTRAINT leads_product_interested_chk CHECK (product_interested IN ('', 'Hybrid', 'On-grid', 'Commercial')),
  ADD CONSTRAINT leads_latitude_chk CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT leads_longitude_chk CHECK (longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT leads_lost_reason_chk CHECK (status <> 'lost' OR lost_reason <> ''),
  ADD CONSTRAINT leads_version_chk CHECK (version >= 1);

ALTER TABLE cases
  ADD CONSTRAINT cases_state_chk CHECK (state IN ('Chhattisgarh', 'Odisha')),
  ADD CONSTRAINT cases_payment_mode_chk CHECK (preferred_payment_mode IN ('', 'Cash', 'Loan', 'Subsidy Cheque')),
  ADD CONSTRAINT cases_subsidy_cheque_odisha_chk CHECK (preferred_payment_mode <> 'Subsidy Cheque' OR state = 'Odisha'),
  ADD CONSTRAINT cases_bp_sc_chk CHECK (bp_sc_number <> ''),
  ADD CONSTRAINT cases_customer_chk CHECK (customer_name <> ''),
  ADD CONSTRAINT cases_latitude_chk CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT cases_longitude_chk CHECK (longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT cases_workflow_chk CHECK (workflow_version >= 1),
  ADD CONSTRAINT cases_version_chk CHECK (version >= 1);

ALTER TABLE quotation
  ADD CONSTRAINT quotation_status_chk CHECK (status IN ('draft', 'sent')),
  ADD CONSTRAINT quotation_sent_date_chk CHECK (status <> 'sent' OR actual_date IS NOT NULL),
  ADD CONSTRAINT quotation_revision_chk CHECK (revision >= 0),
  ADD CONSTRAINT quotation_counts_chk CHECK (panel_count >= 0 AND panel_wp >= 0 AND validity_days >= 1);

ALTER TABLE issues
  ADD CONSTRAINT issues_status_chk CHECK (status IN ('open', 'resolved')),
  ADD CONSTRAINT issues_resolved_chk CHECK (status = 'open' OR resolved_at IS NOT NULL);

ALTER TABLE assign_work
  ADD CONSTRAINT assign_work_record_chk CHECK (record_type IN ('lead', 'case')),
  ADD CONSTRAINT assign_work_action_chk CHECK (action IN ('assigned', 'removed')),
  ADD CONSTRAINT assign_work_kind_chk CHECK (kind IN ('temporary', 'permanent'));

ALTER TABLE attachments
  ADD CONSTRAINT attachments_owner_chk CHECK (num_nonnulls(lead_id, case_id, case_step_id, quotation_id, issue_id) >= 1),
  ADD CONSTRAINT attachments_path_chk CHECK (path <> ''),
  ADD CONSTRAINT attachments_position_chk CHECK (position >= 0);

ALTER TABLE steps ADD CONSTRAINT steps_sort_chk CHECK (sort_order >= 0);

-- Timing and hold rules of a page visit.
ALTER TABLE case_steps
  ADD CONSTRAINT case_steps_attempt_chk CHECK (attempt >= 1),
  ADD CONSTRAINT case_steps_actual_after_arrival_chk CHECK (actual_date >= timestamp),
  ADD CONSTRAINT case_steps_closed_after_arrival_chk CHECK (closed_at >= timestamp),
  ADD CONSTRAINT case_steps_done_or_closed_chk CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT case_steps_done_no_hold_chk CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT case_steps_code_needs_reason_chk CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT case_steps_work_status_chk CHECK (work_status IN ('Done', 'Not Done', 'Send For Approval')),
  ADD CONSTRAINT case_steps_version_chk CHECK (version >= 1);

-- Fixed choices of the page forms (lib/validate.js, lib/processConfig.js).
ALTER TABLE document_receive
  ADD CONSTRAINT document_receive_through_chk CHECK (received_through IN ('WhatsApp', 'Email', 'Physical / Courier', 'Field visit')),
  ADD CONSTRAINT document_receive_system_type_chk CHECK (system_type IN ('Tata', 'Non-Tata')),
  ADD CONSTRAINT document_receive_payment_mode_chk CHECK (payment_mode IN ('', 'Cash', 'Loan', 'Subsidy Cheque')),
  ADD CONSTRAINT document_receive_doc_status_chk CHECK (
    coalesce(aadhaar_status, 'Proper') IN ('Proper', 'Correction Required') AND coalesce(pan_status, 'Proper') IN ('Proper', 'Correction Required') AND
    coalesce(passbook_status, 'Proper') IN ('Proper', 'Correction Required') AND coalesce(bill_status, 'Proper') IN ('Proper', 'Correction Required'));
ALTER TABLE login_pmsg
  ADD CONSTRAINT login_pmsg_check_chk CHECK (login_check IN ('Login Done', 'Login Hold', 'Name Correction', 'Owner Change')),
  ADD CONSTRAINT login_pmsg_route_chk CHECK (route IN ('nameCorrection', 'ownerChange'));
ALTER TABLE make_agreement ADD CONSTRAINT make_agreement_stamp_chk CHECK (stamp_amount IN (10, 50));
ALTER TABLE survey_list ADD CONSTRAINT survey_list_smart_meter_chk CHECK (smart_meter_present IN ('Yes', 'No'));
ALTER TABLE payment_work_start
  ADD CONSTRAINT payment_work_start_mode_chk CHECK (payment_mode IN ('Cash', 'Loan', 'Subsidy Cheque')),
  ADD CONSTRAINT payment_work_start_corridor_chk CHECK (corridor IN ('Regular', 'Special'));
ALTER TABLE phs_loan_decision ADD CONSTRAINT phs_loan_decision_chk CHECK (loan_decision IN ('Sanctioned', 'Rejected'));
ALTER TABLE "90_percent_payment_received" ADD CONSTRAINT payment_received_chk CHECK (payment_received IN ('Yes', 'No'));
ALTER TABLE subsidy_cheque_docs ADD CONSTRAINT subsidy_cheque_docs_agreement_chk CHECK (agreement_confirmed IN ('Yes', 'No'));
ALTER TABLE accounts_cash_receipt ADD CONSTRAINT accounts_cash_receipt_status_chk CHECK (receipt_status IN ('90% Cash Received', 'Cash Below 90%', 'Dispatch Without Cash or Down Payment'));
ALTER TABLE inspection_filing ADD CONSTRAINT inspection_filing_route_chk CHECK (inspection_route IN ('CSEB / CSPDCL', 'TPWODL Portal'));
ALTER TABLE je_site_inspection ADD CONSTRAINT je_site_inspection_approval_chk CHECK (je_approval IN ('Approved', 'Rejected'));
ALTER TABLE plant_commissioning ADD CONSTRAINT plant_commissioning_yes_no_chk CHECK (login_shared IN ('Yes', 'No') AND plant_switched_on IN ('Yes', 'No'));
ALTER TABLE portal_approval ADD CONSTRAINT portal_approval_status_chk CHECK (portal_status IN ('Approved', 'Revert'));
ALTER TABLE cheque_deposit ADD CONSTRAINT cheque_deposit_status_chk CHECK (cheque_status IN ('Cleared', 'Bounced'));
ALTER TABLE warranty_handover
  ADD CONSTRAINT warranty_handover_type_chk CHECK (warranty_type IN ('Tata', 'Non-Tata')),
  ADD CONSTRAINT warranty_handover_balance_chk CHECK (balance_status IN ('Cleared', 'Pending'));

-- A master-linked column always carries its own list name.
ALTER TABLE leads ADD CONSTRAINT leads_master_types_chk CHECK (branch_type = 'branch' AND dealer_type = 'dealer' AND liaisoning_type = 'liaisoning' AND route_type = 'route');
ALTER TABLE cases ADD CONSTRAINT cases_master_types_chk CHECK (branch_type = 'branch' AND dealer_type = 'dealer' AND liaisoning_type = 'liaisoning' AND route_type = 'route');
ALTER TABLE bank_file_ready ADD CONSTRAINT bank_file_ready_master_types_chk CHECK (responsible_person_type = 'responsiblePerson' AND bank_route_type = 'route');
ALTER TABLE assign_installer ADD CONSTRAINT assign_installer_master_types_chk CHECK (installer_type = 'installer');
ALTER TABLE installation_pending ADD CONSTRAINT installation_pending_master_types_chk CHECK (installer_type = 'installer');

-- ======================================================== triggers
-- Optimistic lock: every update raises version; the app updates "WHERE id = ? AND version = ?".
CREATE OR REPLACE FUNCTION public.bump_version() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.version := OLD.version + 1;
  RETURN NEW;
END $$;
CREATE TRIGGER leads_version BEFORE UPDATE ON leads FOR EACH ROW EXECUTE FUNCTION public.bump_version();
CREATE TRIGGER cases_version BEFORE UPDATE ON cases FOR EACH ROW EXECUTE FUNCTION public.bump_version();
CREATE TRIGGER case_steps_version BEFORE UPDATE ON case_steps FOR EACH ROW EXECUTE FUNCTION public.bump_version();

-- Hold is allowed only on the pages that can hold (steps.can_hold).
CREATE OR REPLACE FUNCTION public.check_step_hold() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.hold_reason IS NOT NULL AND NOT (SELECT can_hold FROM steps WHERE step_key = NEW.step_key) THEN
    RAISE EXCEPTION 'Page % cannot be put on hold', NEW.step_key;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER case_steps_hold BEFORE INSERT OR UPDATE ON case_steps FOR EACH ROW EXECUTE FUNCTION public.check_step_hold();

-- Audit log: one row per change. changed_by = SET LOCAL app.user = '<name>' in the app's transaction.
CREATE OR REPLACE FUNCTION public.audit_row() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE o jsonb; n jsonb; j jsonb;
BEGIN
  IF TG_OP <> 'INSERT' THEN o := to_jsonb(OLD) - 'password_hash'; END IF;
  IF TG_OP <> 'DELETE' THEN n := to_jsonb(NEW) - 'password_hash'; END IF;
  IF TG_OP = 'UPDATE' AND o = n THEN RETURN NULL; END IF;
  j := coalesce(n, o);
  INSERT INTO audit_log (table_name, record_id, action, old_data, new_data, changed_by)
  VALUES (TG_TABLE_NAME,
          coalesce(j->>'id', j->>'step_key', j->>'code', concat_ws(':', j->>'page_slug', j->>'user_id')),
          TG_OP, o, n, nullif(current_setting('app.user', true), ''));
  RETURN NULL;
END $$;
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('audit_log', '_prisma_migrations') LOOP
    EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row()', left(t || '_audit', 63), t);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.bump_version(), public.check_step_hold(), public.audit_row() FROM PUBLIC;

-- ======================================================== RLS (no policies: the anon / public key cannot read or write)
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

DROP SCHEMA legacy CASCADE;
COMMIT;
