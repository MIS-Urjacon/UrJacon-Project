-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'user', 'management', 'marketing', 'crm', 'processing', 'login', 'documentation', 'banking', 'accounts', 'dispatch', 'service', 'discom');

-- CreateEnum
CREATE TYPE "PageStatus" AS ENUM ('pending', 'done', 'hold');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "role" "Role" NOT NULL DEFAULT 'user',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "pages" JSONB,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "masters" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "masters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_default_assignees" (
    "page_slug" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "page_default_assignees_pkey" PRIMARY KEY ("page_slug","user_id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "lead_stage" TEXT NOT NULL DEFAULT 'new',
    "lost_reason" TEXT NOT NULL DEFAULT '',
    "created_by" TEXT,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3),
    "converted_case_id" TEXT,
    "converted_at" TIMESTAMP(3),
    "customer_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "village" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "location_accuracy" DECIMAL(10,2),
    "location_captured_at" TIMESTAMP(3),
    "location_photo" JSONB,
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
    "branch" TEXT NOT NULL DEFAULT '',
    "dealer" TEXT NOT NULL DEFAULT '',
    "liaisoning" TEXT NOT NULL DEFAULT '',
    "route" TEXT NOT NULL DEFAULT '',
    "product_code" TEXT NOT NULL DEFAULT '',
    "brand" TEXT NOT NULL DEFAULT '',
    "doc_aadhaar" BOOLEAN NOT NULL DEFAULT false,
    "doc_pan" BOOLEAN NOT NULL DEFAULT false,
    "doc_passbook" BOOLEAN NOT NULL DEFAULT false,
    "doc_bill" BOOLEAN NOT NULL DEFAULT false,
    "doc_terrace_photo" BOOLEAN NOT NULL DEFAULT false,
    "ownership_document" JSONB,
    "extra" JSONB,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_tracker" (
    "id" SERIAL NOT NULL,
    "lead_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "contact_type" TEXT NOT NULL DEFAULT '',
    "response" TEXT NOT NULL DEFAULT '',
    "next_follow_up" TIMESTAMP(3),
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
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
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
    "panel_count" INTEGER NOT NULL DEFAULT 0,
    "panel_wp" INTEGER NOT NULL DEFAULT 0,
    "panel_brand" TEXT NOT NULL DEFAULT '',
    "inverter" TEXT NOT NULL DEFAULT '',
    "meter" TEXT NOT NULL DEFAULT '',
    "included" TEXT NOT NULL DEFAULT '',
    "prepared_by" TEXT NOT NULL DEFAULT '',
    "payment_mode" TEXT NOT NULL DEFAULT '',
    "product_code" TEXT NOT NULL DEFAULT '',
    "validity_days" INTEGER NOT NULL DEFAULT 15,
    "notes" TEXT NOT NULL DEFAULT '',
    "terms" TEXT NOT NULL DEFAULT '',
    "files" JSONB,
    "proposal" JSONB,
    "subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "prepared_by_role" TEXT NOT NULL DEFAULT '',
    "extra" JSONB,

    CONSTRAINT "quotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "workflow_version" INTEGER NOT NULL DEFAULT 3,
    "stage" TEXT NOT NULL DEFAULT 'documentReceive',
    "bp_sc_number" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "village" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "location_accuracy" DECIMAL(10,2),
    "location_captured_at" TIMESTAMP(3),
    "lead_source" TEXT NOT NULL DEFAULT '',
    "lead_date" TIMESTAMP(3),
    "field_staff" TEXT NOT NULL DEFAULT '',
    "commission" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deal_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "kw_wanted" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "central_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "state_subsidy" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "preferred_payment_mode" TEXT NOT NULL DEFAULT '',
    "branch" TEXT NOT NULL DEFAULT '',
    "dealer" TEXT NOT NULL DEFAULT '',
    "liaisoning" TEXT NOT NULL DEFAULT '',
    "route" TEXT NOT NULL DEFAULT '',
    "product_code" TEXT NOT NULL DEFAULT '',
    "brand" TEXT NOT NULL DEFAULT '',
    "ownership_document" JSONB,
    "extra" JSONB,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_details_sent" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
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
    "reported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "resolved_by" TEXT NOT NULL DEFAULT '',
    "from_label" TEXT NOT NULL DEFAULT '',
    "files" JSONB,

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
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seen_at" TIMESTAMP(3),

    CONSTRAINT "assign_work_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_receive" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
    "aadhaar_files" JSONB,
    "pan_name" TEXT,
    "pan_matched" BOOLEAN,
    "pan_status" TEXT,
    "pan_files" JSONB,
    "passbook_name" TEXT,
    "passbook_matched" BOOLEAN,
    "passbook_status" TEXT,
    "passbook_files" JSONB,
    "bill_name" TEXT,
    "bill_matched" BOOLEAN,
    "bill_status" TEXT,
    "bill_files" JSONB,
    "terrace_photo_files" JSONB,
    "correction_type" TEXT,
    "correction_reason" TEXT,
    "verification_result" TEXT,

    CONSTRAINT "document_receive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_verification" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "aadhaar_verified" BOOLEAN,
    "pan_verified" BOOLEAN,
    "passbook_verified" BOOLEAN,
    "bill_verified" BOOLEAN,

    CONSTRAINT "document_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_pmsg" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "login_check" TEXT,
    "application_no" TEXT,
    "route" TEXT,
    "retry_date" DATE,

    CONSTRAINT "login_pmsg_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "name_correction" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "corrected_name" TEXT,
    "correction_files" JSONB,

    CONSTRAINT "name_correction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_change" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "new_owner_name" TEXT,
    "owner_files" JSONB,

    CONSTRAINT "owner_change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "make_agreement" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "agreement_date" DATE,
    "stamp_amount" DECIMAL(14,2),
    "agreement_files" JSONB,

    CONSTRAINT "make_agreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_list" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
    "photo_files" JSONB,
    "surveyor_remarks" TEXT,

    CONSTRAINT "survey_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_work_start" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "payment_mode" TEXT,
    "corridor" TEXT,

    CONSTRAINT "payment_work_start_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jansamarth" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "approval_date" DATE,
    "bank_file_files" JSONB,

    CONSTRAINT "jansamarth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_file_ready" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "bank" TEXT,
    "bank_branch" TEXT,
    "bank_quotation" DECIMAL(14,2),
    "responsible_person" TEXT,
    "bank_route" TEXT,
    "bank_office" TEXT,

    CONSTRAINT "bank_file_ready_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_submission_in_bank" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "submission_files" JSONB,

    CONSTRAINT "file_submission_in_bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phs_loan_decision" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "loan_decision" TEXT,
    "sanctioned_amount" DECIMAL(14,2),
    "rejection_reason" TEXT,

    CONSTRAINT "phs_loan_decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_70_percent" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "amount_received" DECIMAL(14,2),

    CONSTRAINT "bank_70_percent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "down_payment" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "amount_received" DECIMAL(14,2),

    CONSTRAINT "down_payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ask_90_percent_payment" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,

    CONSTRAINT "ask_90_percent_payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "90_percent_payment_received" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "payment_received" TEXT,

    CONSTRAINT "90_percent_payment_received_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "check_for_approval" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "approver" TEXT,
    "approval_files" JSONB,

    CONSTRAINT "check_for_approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_cheque_docs" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "receipt_status" TEXT,
    "receipt_no" TEXT,
    "amount_received" DECIMAL(14,2),
    "receipt_date" DATE,
    "signed_by" TEXT,
    "receipt_files" JSONB,
    "invoice_files" JSONB,

    CONSTRAINT "accounts_cash_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatch" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "dispatch_date" DATE,
    "material_list" TEXT,
    "dispatched_by" TEXT,
    "delivered_by" TEXT,

    CONSTRAINT "dispatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_dispatch" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "installer_name" TEXT,
    "assign_date" DATE,

    CONSTRAINT "assign_installer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "installation_pending" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "installation_date" DATE,
    "installer_name" TEXT,
    "panel_serial_files" JSONB,
    "inverter_serial_files" JSONB,
    "plant_geotag_files" JSONB,

    CONSTRAINT "installation_pending_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_dcr" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "bill_no" TEXT,
    "dcr_no" TEXT,
    "document_date" DATE,
    "invoice_files" JSONB,
    "dcr_files" JSONB,
    "work_completion_files" JSONB,

    CONSTRAINT "bill_dcr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_submission" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "application_no" TEXT,
    "submission_date" DATE,

    CONSTRAINT "portal_submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspection_filing" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "inspection_route" TEXT,
    "filed_date" DATE,
    "filed_by" TEXT,
    "route_lead_time" DECIMAL(8,2),
    "inspection_files" JSONB,

    CONSTRAINT "inspection_filing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meter_installation" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "meter_images" JSONB,
    "meter_geotag_files" JSONB,

    CONSTRAINT "meter_installation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "je_site_inspection" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "je_visit_date" DATE,
    "je_approval" TEXT,

    CONSTRAINT "je_site_inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plant_commissioning" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "configuration_date" DATE,
    "inverter_id" TEXT,
    "login_shared" TEXT,
    "plant_switched_on" TEXT,

    CONSTRAINT "plant_commissioning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_approval" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "portal_status" TEXT,
    "portal_approval_date" DATE,
    "reverification" TEXT,
    "duplicate_serial" TEXT,

    CONSTRAINT "portal_approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tariff_code_check" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,

    CONSTRAINT "tariff_code_check_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_30_percent_file" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "submitted_date" DATE,
    "final_bank_files" JSONB,

    CONSTRAINT "final_30_percent_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "final_30_percent_received" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "amount" DECIMAL(14,2),
    "received_date" DATE,

    CONSTRAINT "final_30_percent_received_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_redeem" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "redeem_date" DATE,
    "subsidy_reference" TEXT,

    CONSTRAINT "subsidy_redeem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subsidy_disbursal" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "central_disbursal_date" DATE,
    "state_disbursal_date" DATE,

    CONSTRAINT "subsidy_disbursal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cheque_deposit" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
    "central_deposit_date" DATE,
    "state_deposit_date" DATE,
    "cheque_status" TEXT,

    CONSTRAINT "cheque_deposit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "balance_clearance" (
    "id" SERIAL NOT NULL,
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
    "case_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "planned_date" TIMESTAMP(3),
    "actual_date" TIMESTAMP(3),
    "status" "PageStatus" NOT NULL DEFAULT 'pending',
    "hold_code" TEXT,
    "remark" TEXT,
    "submitted_by" TEXT,
    "hold_reason" TEXT,
    "work_status" TEXT,
    "extra" JSONB,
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
CREATE INDEX "issues_case_id_status_idx" ON "issues"("case_id", "status");

-- CreateIndex
CREATE INDEX "assign_work_assigned_to_id_seen_at_idx" ON "assign_work"("assigned_to_id", "seen_at");

-- CreateIndex
CREATE UNIQUE INDEX "document_receive_case_id_key" ON "document_receive"("case_id");

-- CreateIndex
CREATE INDEX "document_receive_status_planned_date_idx" ON "document_receive"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "document_verification_case_id_key" ON "document_verification"("case_id");

-- CreateIndex
CREATE INDEX "document_verification_status_planned_date_idx" ON "document_verification"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "login_pmsg_case_id_key" ON "login_pmsg"("case_id");

-- CreateIndex
CREATE INDEX "login_pmsg_status_planned_date_idx" ON "login_pmsg"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "name_correction_case_id_key" ON "name_correction"("case_id");

-- CreateIndex
CREATE INDEX "name_correction_status_planned_date_idx" ON "name_correction"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "owner_change_case_id_key" ON "owner_change"("case_id");

-- CreateIndex
CREATE INDEX "owner_change_status_planned_date_idx" ON "owner_change"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "make_agreement_case_id_key" ON "make_agreement"("case_id");

-- CreateIndex
CREATE INDEX "make_agreement_status_planned_date_idx" ON "make_agreement"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "survey_list_case_id_key" ON "survey_list"("case_id");

-- CreateIndex
CREATE INDEX "survey_list_status_planned_date_idx" ON "survey_list"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "payment_work_start_case_id_key" ON "payment_work_start"("case_id");

-- CreateIndex
CREATE INDEX "payment_work_start_status_planned_date_idx" ON "payment_work_start"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "jansamarth_case_id_key" ON "jansamarth"("case_id");

-- CreateIndex
CREATE INDEX "jansamarth_status_planned_date_idx" ON "jansamarth"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "bank_file_ready_case_id_key" ON "bank_file_ready"("case_id");

-- CreateIndex
CREATE INDEX "bank_file_ready_status_planned_date_idx" ON "bank_file_ready"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "file_submission_in_bank_case_id_key" ON "file_submission_in_bank"("case_id");

-- CreateIndex
CREATE INDEX "file_submission_in_bank_status_planned_date_idx" ON "file_submission_in_bank"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "phs_loan_decision_case_id_key" ON "phs_loan_decision"("case_id");

-- CreateIndex
CREATE INDEX "phs_loan_decision_status_planned_date_idx" ON "phs_loan_decision"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "bank_70_percent_case_id_key" ON "bank_70_percent"("case_id");

-- CreateIndex
CREATE INDEX "bank_70_percent_status_planned_date_idx" ON "bank_70_percent"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "down_payment_case_id_key" ON "down_payment"("case_id");

-- CreateIndex
CREATE INDEX "down_payment_status_planned_date_idx" ON "down_payment"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "ask_90_percent_payment_case_id_key" ON "ask_90_percent_payment"("case_id");

-- CreateIndex
CREATE INDEX "ask_90_percent_payment_status_planned_date_idx" ON "ask_90_percent_payment"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "90_percent_payment_received_case_id_key" ON "90_percent_payment_received"("case_id");

-- CreateIndex
CREATE INDEX "90_percent_payment_received_status_planned_date_idx" ON "90_percent_payment_received"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "check_for_approval_case_id_key" ON "check_for_approval"("case_id");

-- CreateIndex
CREATE INDEX "check_for_approval_status_planned_date_idx" ON "check_for_approval"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_cheque_docs_case_id_key" ON "subsidy_cheque_docs"("case_id");

-- CreateIndex
CREATE INDEX "subsidy_cheque_docs_status_planned_date_idx" ON "subsidy_cheque_docs"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_cash_receipt_case_id_key" ON "accounts_cash_receipt"("case_id");

-- CreateIndex
CREATE INDEX "accounts_cash_receipt_status_planned_date_idx" ON "accounts_cash_receipt"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_case_id_key" ON "dispatch"("case_id");

-- CreateIndex
CREATE INDEX "dispatch_status_planned_date_idx" ON "dispatch"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "cash_dispatch_case_id_key" ON "cash_dispatch"("case_id");

-- CreateIndex
CREATE INDEX "cash_dispatch_status_planned_date_idx" ON "cash_dispatch"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "assign_installer_case_id_key" ON "assign_installer"("case_id");

-- CreateIndex
CREATE INDEX "assign_installer_status_planned_date_idx" ON "assign_installer"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "installation_pending_case_id_key" ON "installation_pending"("case_id");

-- CreateIndex
CREATE INDEX "installation_pending_status_planned_date_idx" ON "installation_pending"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "bill_dcr_case_id_key" ON "bill_dcr"("case_id");

-- CreateIndex
CREATE INDEX "bill_dcr_status_planned_date_idx" ON "bill_dcr"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "portal_submission_case_id_key" ON "portal_submission"("case_id");

-- CreateIndex
CREATE INDEX "portal_submission_status_planned_date_idx" ON "portal_submission"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "inspection_filing_case_id_key" ON "inspection_filing"("case_id");

-- CreateIndex
CREATE INDEX "inspection_filing_status_planned_date_idx" ON "inspection_filing"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "meter_installation_case_id_key" ON "meter_installation"("case_id");

-- CreateIndex
CREATE INDEX "meter_installation_status_planned_date_idx" ON "meter_installation"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "je_site_inspection_case_id_key" ON "je_site_inspection"("case_id");

-- CreateIndex
CREATE INDEX "je_site_inspection_status_planned_date_idx" ON "je_site_inspection"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "plant_commissioning_case_id_key" ON "plant_commissioning"("case_id");

-- CreateIndex
CREATE INDEX "plant_commissioning_status_planned_date_idx" ON "plant_commissioning"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "portal_approval_case_id_key" ON "portal_approval"("case_id");

-- CreateIndex
CREATE INDEX "portal_approval_status_planned_date_idx" ON "portal_approval"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "tariff_code_check_case_id_key" ON "tariff_code_check"("case_id");

-- CreateIndex
CREATE INDEX "tariff_code_check_status_planned_date_idx" ON "tariff_code_check"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "final_30_percent_file_case_id_key" ON "final_30_percent_file"("case_id");

-- CreateIndex
CREATE INDEX "final_30_percent_file_status_planned_date_idx" ON "final_30_percent_file"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "final_30_percent_received_case_id_key" ON "final_30_percent_received"("case_id");

-- CreateIndex
CREATE INDEX "final_30_percent_received_status_planned_date_idx" ON "final_30_percent_received"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_redeem_case_id_key" ON "subsidy_redeem"("case_id");

-- CreateIndex
CREATE INDEX "subsidy_redeem_status_planned_date_idx" ON "subsidy_redeem"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "subsidy_disbursal_case_id_key" ON "subsidy_disbursal"("case_id");

-- CreateIndex
CREATE INDEX "subsidy_disbursal_status_planned_date_idx" ON "subsidy_disbursal"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "cheque_deposit_case_id_key" ON "cheque_deposit"("case_id");

-- CreateIndex
CREATE INDEX "cheque_deposit_status_planned_date_idx" ON "cheque_deposit"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "balance_clearance_case_id_key" ON "balance_clearance"("case_id");

-- CreateIndex
CREATE INDEX "balance_clearance_status_planned_date_idx" ON "balance_clearance"("status", "planned_date");

-- CreateIndex
CREATE UNIQUE INDEX "warranty_handover_case_id_key" ON "warranty_handover"("case_id");

-- CreateIndex
CREATE INDEX "warranty_handover_status_planned_date_idx" ON "warranty_handover"("status", "planned_date");

-- AddForeignKey
ALTER TABLE "page_default_assignees" ADD CONSTRAINT "page_default_assignees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_tracker" ADD CONSTRAINT "call_tracker_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotation" ADD CONSTRAINT "quotation_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_details_sent" ADD CONSTRAINT "payment_details_sent_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_work" ADD CONSTRAINT "assign_work_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_receive" ADD CONSTRAINT "document_receive_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_verification" ADD CONSTRAINT "document_verification_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_pmsg" ADD CONSTRAINT "login_pmsg_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "name_correction" ADD CONSTRAINT "name_correction_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_change" ADD CONSTRAINT "owner_change_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "make_agreement" ADD CONSTRAINT "make_agreement_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_list" ADD CONSTRAINT "survey_list_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_work_start" ADD CONSTRAINT "payment_work_start_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jansamarth" ADD CONSTRAINT "jansamarth_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_file_ready" ADD CONSTRAINT "bank_file_ready_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_submission_in_bank" ADD CONSTRAINT "file_submission_in_bank_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phs_loan_decision" ADD CONSTRAINT "phs_loan_decision_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_70_percent" ADD CONSTRAINT "bank_70_percent_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "down_payment" ADD CONSTRAINT "down_payment_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ask_90_percent_payment" ADD CONSTRAINT "ask_90_percent_payment_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "90_percent_payment_received" ADD CONSTRAINT "90_percent_payment_received_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "check_for_approval" ADD CONSTRAINT "check_for_approval_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_cheque_docs" ADD CONSTRAINT "subsidy_cheque_docs_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts_cash_receipt" ADD CONSTRAINT "accounts_cash_receipt_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch" ADD CONSTRAINT "dispatch_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_dispatch" ADD CONSTRAINT "cash_dispatch_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assign_installer" ADD CONSTRAINT "assign_installer_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "installation_pending" ADD CONSTRAINT "installation_pending_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_dcr" ADD CONSTRAINT "bill_dcr_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_submission" ADD CONSTRAINT "portal_submission_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_filing" ADD CONSTRAINT "inspection_filing_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_installation" ADD CONSTRAINT "meter_installation_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "je_site_inspection" ADD CONSTRAINT "je_site_inspection_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plant_commissioning" ADD CONSTRAINT "plant_commissioning_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_approval" ADD CONSTRAINT "portal_approval_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tariff_code_check" ADD CONSTRAINT "tariff_code_check_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_30_percent_file" ADD CONSTRAINT "final_30_percent_file_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "final_30_percent_received" ADD CONSTRAINT "final_30_percent_received_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_redeem" ADD CONSTRAINT "subsidy_redeem_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subsidy_disbursal" ADD CONSTRAINT "subsidy_disbursal_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cheque_deposit" ADD CONSTRAINT "cheque_deposit_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_clearance" ADD CONSTRAINT "balance_clearance_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_handover" ADD CONSTRAINT "warranty_handover_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Row Level Security on every table, no policies: the anon / public API key cannot read or write
-- these tables (users holds password hashes). Server code with a direct DB connection is not affected.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
