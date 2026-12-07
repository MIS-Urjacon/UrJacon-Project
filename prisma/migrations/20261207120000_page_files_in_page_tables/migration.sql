-- Files uploaded on a case page are now kept IN that page's own table (one jsonb column per upload field, [{url, name, type?}]),
-- not as rows of the generic `attachments` table. Example: document_receive.ownership_files, survey_list.photo_files.
-- `attachments` keeps only the files of leads, quotations, issues and a case's own ownership document.

-- 1. Two pages had no table of their own although they take uploads.
CREATE TABLE "file_submission" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    CONSTRAINT "file_submission_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "file_submission_case_step_id_key" ON "file_submission"("case_step_id");
ALTER TABLE "file_submission" ADD CONSTRAINT "file_submission_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "meter_installation" (
    "id" SERIAL NOT NULL,
    "case_step_id" INTEGER NOT NULL,
    CONSTRAINT "meter_installation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "meter_installation_case_step_id_key" ON "meter_installation"("case_step_id");
ALTER TABLE "meter_installation" ADD CONSTRAINT "meter_installation_case_step_id_fkey" FOREIGN KEY ("case_step_id") REFERENCES "case_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 2. One jsonb column per upload field.
ALTER TABLE "document_receive" ADD COLUMN "aadhaar_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_aadhaar_files_chk" CHECK (jsonb_typeof("aadhaar_files") = 'array');
ALTER TABLE "document_receive" ADD COLUMN "pan_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_pan_files_chk" CHECK (jsonb_typeof("pan_files") = 'array');
ALTER TABLE "document_receive" ADD COLUMN "passbook_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_passbook_files_chk" CHECK (jsonb_typeof("passbook_files") = 'array');
ALTER TABLE "document_receive" ADD COLUMN "bill_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_bill_files_chk" CHECK (jsonb_typeof("bill_files") = 'array');
ALTER TABLE "document_receive" ADD COLUMN "terrace_photo_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_terrace_photo_files_chk" CHECK (jsonb_typeof("terrace_photo_files") = 'array');
ALTER TABLE "document_receive" ADD COLUMN "ownership_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "document_receive_ownership_files_chk" CHECK (jsonb_typeof("ownership_files") = 'array');
ALTER TABLE "name_correction" ADD COLUMN "correction_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "name_correction_correction_files_chk" CHECK (jsonb_typeof("correction_files") = 'array');
ALTER TABLE "owner_change" ADD COLUMN "owner_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "owner_change_owner_files_chk" CHECK (jsonb_typeof("owner_files") = 'array');
ALTER TABLE "make_agreement" ADD COLUMN "agreement_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "make_agreement_agreement_files_chk" CHECK (jsonb_typeof("agreement_files") = 'array');
ALTER TABLE "survey_list" ADD COLUMN "photo_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "survey_list_photo_files_chk" CHECK (jsonb_typeof("photo_files") = 'array');
ALTER TABLE "jansamarth" ADD COLUMN "bank_file_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "jansamarth_bank_file_files_chk" CHECK (jsonb_typeof("bank_file_files") = 'array');
ALTER TABLE "file_submission" ADD COLUMN "submission_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "file_submission_submission_files_chk" CHECK (jsonb_typeof("submission_files") = 'array');
ALTER TABLE "check_for_approval" ADD COLUMN "approval_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "check_for_approval_approval_files_chk" CHECK (jsonb_typeof("approval_files") = 'array');
ALTER TABLE "accounts_cash_receipt" ADD COLUMN "receipt_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "accounts_cash_receipt_receipt_files_chk" CHECK (jsonb_typeof("receipt_files") = 'array');
ALTER TABLE "accounts_cash_receipt" ADD COLUMN "invoice_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "accounts_cash_receipt_invoice_files_chk" CHECK (jsonb_typeof("invoice_files") = 'array');
ALTER TABLE "installation_pending" ADD COLUMN "panel_serial_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "installation_pending_panel_serial_files_chk" CHECK (jsonb_typeof("panel_serial_files") = 'array');
ALTER TABLE "installation_pending" ADD COLUMN "inverter_serial_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "installation_pending_inverter_serial_files_chk" CHECK (jsonb_typeof("inverter_serial_files") = 'array');
ALTER TABLE "installation_pending" ADD COLUMN "plant_geotag_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "installation_pending_plant_geotag_files_chk" CHECK (jsonb_typeof("plant_geotag_files") = 'array');
ALTER TABLE "bill_dcr" ADD COLUMN "invoice_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "bill_dcr_invoice_files_chk" CHECK (jsonb_typeof("invoice_files") = 'array');
ALTER TABLE "bill_dcr" ADD COLUMN "dcr_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "bill_dcr_dcr_files_chk" CHECK (jsonb_typeof("dcr_files") = 'array');
ALTER TABLE "bill_dcr" ADD COLUMN "work_completion_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "bill_dcr_work_completion_files_chk" CHECK (jsonb_typeof("work_completion_files") = 'array');
ALTER TABLE "inspection_filing" ADD COLUMN "inspection_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "inspection_filing_inspection_files_chk" CHECK (jsonb_typeof("inspection_files") = 'array');
ALTER TABLE "meter_installation" ADD COLUMN "meter_images" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "meter_installation_meter_images_chk" CHECK (jsonb_typeof("meter_images") = 'array');
ALTER TABLE "meter_installation" ADD COLUMN "meter_geotag_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "meter_installation_meter_geotag_files_chk" CHECK (jsonb_typeof("meter_geotag_files") = 'array');
ALTER TABLE "final_30_percent_file" ADD COLUMN "final_bank_files" JSONB NOT NULL DEFAULT '[]'::jsonb, ADD CONSTRAINT "final_30_percent_file_final_bank_files_chk" CHECK (jsonb_typeof("final_bank_files") = 'array');

-- 3. Move the files already uploaded (40 rows) into their page's table, then remove them from `attachments`.
-- A page row is created first when the page has none (a page that only held files).
INSERT INTO "document_receive" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'documentReceive' AND a.kind IN ('aadhaarFiles', 'panFiles', 'passbookFiles', 'billFiles', 'terracePhotoFiles', 'ownershipFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "document_receive" t SET "aadhaar_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'aadhaarFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'aadhaarFiles';
UPDATE "document_receive" t SET "pan_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'panFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'panFiles';
UPDATE "document_receive" t SET "passbook_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'passbookFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'passbookFiles';
UPDATE "document_receive" t SET "bill_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'billFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'billFiles';
UPDATE "document_receive" t SET "terrace_photo_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'terracePhotoFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'terracePhotoFiles';
UPDATE "document_receive" t SET "ownership_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'documentReceive' AND a.kind = 'ownershipFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'documentReceive' AND a.kind = 'ownershipFiles';
INSERT INTO "name_correction" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'nameCorrection' AND a.kind IN ('correctionFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "name_correction" t SET "correction_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'nameCorrection' AND a.kind = 'correctionFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'nameCorrection' AND a.kind = 'correctionFiles';
INSERT INTO "owner_change" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'ownerChange' AND a.kind IN ('ownerFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "owner_change" t SET "owner_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'ownerChange' AND a.kind = 'ownerFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'ownerChange' AND a.kind = 'ownerFiles';
INSERT INTO "make_agreement" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'agreementUpload' AND a.kind IN ('agreementFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "make_agreement" t SET "agreement_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'agreementUpload' AND a.kind = 'agreementFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'agreementUpload' AND a.kind = 'agreementFiles';
INSERT INTO "survey_list" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'siteSurvey' AND a.kind IN ('photoFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "survey_list" t SET "photo_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'siteSurvey' AND a.kind = 'photoFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'siteSurvey' AND a.kind = 'photoFiles';
INSERT INTO "jansamarth" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'janSamarth' AND a.kind IN ('bankFileFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "jansamarth" t SET "bank_file_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'janSamarth' AND a.kind = 'bankFileFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'janSamarth' AND a.kind = 'bankFileFiles';
INSERT INTO "file_submission" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'fileSubmission' AND a.kind IN ('submissionFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "file_submission" t SET "submission_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'fileSubmission' AND a.kind = 'submissionFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'fileSubmission' AND a.kind = 'submissionFiles';
INSERT INTO "check_for_approval" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'cashApproval' AND a.kind IN ('approvalFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "check_for_approval" t SET "approval_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'cashApproval' AND a.kind = 'approvalFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'cashApproval' AND a.kind = 'approvalFiles';
INSERT INTO "accounts_cash_receipt" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'cashReceipt' AND a.kind IN ('receiptFiles', 'invoiceFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "accounts_cash_receipt" t SET "receipt_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'cashReceipt' AND a.kind = 'receiptFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'cashReceipt' AND a.kind = 'receiptFiles';
UPDATE "accounts_cash_receipt" t SET "invoice_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'cashReceipt' AND a.kind = 'invoiceFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'cashReceipt' AND a.kind = 'invoiceFiles';
INSERT INTO "installation_pending" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'installationComplete' AND a.kind IN ('panelSerialFiles', 'inverterSerialFiles', 'plantGeotagFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "installation_pending" t SET "panel_serial_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'installationComplete' AND a.kind = 'panelSerialFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'installationComplete' AND a.kind = 'panelSerialFiles';
UPDATE "installation_pending" t SET "inverter_serial_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'installationComplete' AND a.kind = 'inverterSerialFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'installationComplete' AND a.kind = 'inverterSerialFiles';
UPDATE "installation_pending" t SET "plant_geotag_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'installationComplete' AND a.kind = 'plantGeotagFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'installationComplete' AND a.kind = 'plantGeotagFiles';
INSERT INTO "bill_dcr" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'billDcr' AND a.kind IN ('invoiceFiles', 'dcrFiles', 'workCompletionFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "bill_dcr" t SET "invoice_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'billDcr' AND a.kind = 'invoiceFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'billDcr' AND a.kind = 'invoiceFiles';
UPDATE "bill_dcr" t SET "dcr_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'billDcr' AND a.kind = 'dcrFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'billDcr' AND a.kind = 'dcrFiles';
UPDATE "bill_dcr" t SET "work_completion_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'billDcr' AND a.kind = 'workCompletionFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'billDcr' AND a.kind = 'workCompletionFiles';
INSERT INTO "inspection_filing" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'inspectionFile' AND a.kind IN ('inspectionFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "inspection_filing" t SET "inspection_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'inspectionFile' AND a.kind = 'inspectionFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'inspectionFile' AND a.kind = 'inspectionFiles';
INSERT INTO "meter_installation" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'meterInspection' AND a.kind IN ('meterImages', 'meterGeotagFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "meter_installation" t SET "meter_images" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'meterInspection' AND a.kind = 'meterImages' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'meterInspection' AND a.kind = 'meterImages';
UPDATE "meter_installation" t SET "meter_geotag_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'meterInspection' AND a.kind = 'meterGeotagFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'meterInspection' AND a.kind = 'meterGeotagFiles';
INSERT INTO "final_30_percent_file" ("case_step_id")
SELECT DISTINCT a.case_step_id FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
WHERE cs.step_key = 'finalBankFile' AND a.kind IN ('finalBankFiles')
ON CONFLICT ("case_step_id") DO NOTHING;
UPDATE "final_30_percent_file" t SET "final_bank_files" = x.list FROM (
  SELECT a.case_step_id, jsonb_agg(jsonb_build_object('url', a.path, 'name', a.name) || CASE WHEN a.mime_type <> '' THEN jsonb_build_object('type', a.mime_type) ELSE '{}'::jsonb END ORDER BY a.position) list
  FROM attachments a JOIN case_steps cs ON cs.id = a.case_step_id
  WHERE cs.step_key = 'finalBankFile' AND a.kind = 'finalBankFiles' GROUP BY a.case_step_id) x
WHERE t."case_step_id" = x.case_step_id;
DELETE FROM attachments a USING case_steps cs WHERE cs.id = a.case_step_id AND cs.step_key = 'finalBankFile' AND a.kind = 'finalBankFiles';

-- Nothing may be left behind on a case page.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM attachments WHERE case_step_id IS NOT NULL) THEN
    RAISE EXCEPTION 'attachments still holds case page files that were not moved';
  END IF;
END $$;

-- 4. The two new tables: audit trigger, RLS and the server login's rights like every page table.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['file_submission', 'meter_installation'] LOOP
    EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.audit_row()', left(t || '_audit', 63), t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I', t, r);
    END LOOP;
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.%I TO urjacon_runtime', t);
    EXECUTE format('GRANT USAGE ON SEQUENCE public.%I TO urjacon_runtime', t || '_id_seq');
    EXECUTE format('CREATE POLICY urjacon_runtime_access ON public.%I FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;
