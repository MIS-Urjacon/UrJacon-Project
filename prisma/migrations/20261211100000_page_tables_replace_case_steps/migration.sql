-- One table per page: the visit columns of case_steps (arrived / planned / actual / closed / hold / submitted ...) now live in the
-- page's own table, next to the page's fields. case_steps is kept as case_steps_legacy_20261211 (read only) until it is dropped.
CREATE OR REPLACE FUNCTION check_page_hold() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.hold_reason IS NOT NULL AND NOT (SELECT can_hold FROM steps WHERE step_key = TG_ARGV[0]) THEN
    RAISE EXCEPTION 'Page % cannot be put on hold', TG_ARGV[0];
  END IF;
  RETURN NEW;
END $$;

-- ===== documentReceive -> document_receive
ALTER TABLE "document_receive" DISABLE TRIGGER USER;
ALTER TABLE "document_receive" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "document_receive" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'documentReceive';
INSERT INTO "document_receive" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'documentReceive' AND NOT EXISTS (SELECT 1 FROM "document_receive" t WHERE t.case_step_id = cs.id);
ALTER TABLE "document_receive" DROP COLUMN case_step_id;
ALTER TABLE "document_receive" ENABLE TRIGGER USER;
ALTER TABLE "document_receive" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "document_receive_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "document_receive_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "document_receive_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "document_receive_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "document_receive_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "document_receive_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "document_receive_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "document_receive_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "document_receive_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "document_receive_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "document_receive_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "document_receive_actual_planned_idx" ON "document_receive" (actual_date, planned_date);
CREATE TRIGGER "document_receive_version" BEFORE UPDATE ON "document_receive" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "document_receive_hold" BEFORE INSERT OR UPDATE ON "document_receive" FOR EACH ROW EXECUTE FUNCTION check_page_hold('documentReceive');

-- ===== nameCheck -> document_verification
ALTER TABLE "document_verification" DISABLE TRIGGER USER;
ALTER TABLE "document_verification" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "document_verification" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'nameCheck';
INSERT INTO "document_verification" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'nameCheck' AND NOT EXISTS (SELECT 1 FROM "document_verification" t WHERE t.case_step_id = cs.id);
ALTER TABLE "document_verification" DROP COLUMN case_step_id;
ALTER TABLE "document_verification" ENABLE TRIGGER USER;
ALTER TABLE "document_verification" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "document_verification_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "document_verification_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "document_verification_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "document_verification_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "document_verification_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "document_verification_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "document_verification_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "document_verification_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "document_verification_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "document_verification_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "document_verification_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "document_verification_actual_planned_idx" ON "document_verification" (actual_date, planned_date);
CREATE TRIGGER "document_verification_version" BEFORE UPDATE ON "document_verification" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "document_verification_hold" BEFORE INSERT OR UPDATE ON "document_verification" FOR EACH ROW EXECUTE FUNCTION check_page_hold('nameCheck');

-- ===== login -> login_pmsg
ALTER TABLE "login_pmsg" DISABLE TRIGGER USER;
ALTER TABLE "login_pmsg" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "login_pmsg" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'login';
INSERT INTO "login_pmsg" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'login' AND NOT EXISTS (SELECT 1 FROM "login_pmsg" t WHERE t.case_step_id = cs.id);
ALTER TABLE "login_pmsg" DROP COLUMN case_step_id;
ALTER TABLE "login_pmsg" ENABLE TRIGGER USER;
ALTER TABLE "login_pmsg" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "login_pmsg_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "login_pmsg_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "login_pmsg_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "login_pmsg_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "login_pmsg_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "login_pmsg_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "login_pmsg_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "login_pmsg_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "login_pmsg_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "login_pmsg_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "login_pmsg_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "login_pmsg_actual_planned_idx" ON "login_pmsg" (actual_date, planned_date);
CREATE TRIGGER "login_pmsg_version" BEFORE UPDATE ON "login_pmsg" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "login_pmsg_hold" BEFORE INSERT OR UPDATE ON "login_pmsg" FOR EACH ROW EXECUTE FUNCTION check_page_hold('login');

-- ===== nameCorrection -> name_correction
ALTER TABLE "name_correction" DISABLE TRIGGER USER;
ALTER TABLE "name_correction" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "name_correction" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'nameCorrection';
INSERT INTO "name_correction" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'nameCorrection' AND NOT EXISTS (SELECT 1 FROM "name_correction" t WHERE t.case_step_id = cs.id);
ALTER TABLE "name_correction" DROP COLUMN case_step_id;
ALTER TABLE "name_correction" ENABLE TRIGGER USER;
ALTER TABLE "name_correction" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "name_correction_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "name_correction_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "name_correction_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "name_correction_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "name_correction_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "name_correction_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "name_correction_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "name_correction_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "name_correction_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "name_correction_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "name_correction_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "name_correction_actual_planned_idx" ON "name_correction" (actual_date, planned_date);
CREATE TRIGGER "name_correction_version" BEFORE UPDATE ON "name_correction" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "name_correction_hold" BEFORE INSERT OR UPDATE ON "name_correction" FOR EACH ROW EXECUTE FUNCTION check_page_hold('nameCorrection');

-- ===== ownerChange -> owner_change
ALTER TABLE "owner_change" DISABLE TRIGGER USER;
ALTER TABLE "owner_change" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "owner_change" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'ownerChange';
INSERT INTO "owner_change" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'ownerChange' AND NOT EXISTS (SELECT 1 FROM "owner_change" t WHERE t.case_step_id = cs.id);
ALTER TABLE "owner_change" DROP COLUMN case_step_id;
ALTER TABLE "owner_change" ENABLE TRIGGER USER;
ALTER TABLE "owner_change" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "owner_change_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "owner_change_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "owner_change_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "owner_change_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "owner_change_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "owner_change_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "owner_change_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "owner_change_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "owner_change_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "owner_change_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "owner_change_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "owner_change_actual_planned_idx" ON "owner_change" (actual_date, planned_date);
CREATE TRIGGER "owner_change_version" BEFORE UPDATE ON "owner_change" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "owner_change_hold" BEFORE INSERT OR UPDATE ON "owner_change" FOR EACH ROW EXECUTE FUNCTION check_page_hold('ownerChange');

-- ===== agreementUpload -> make_agreement
ALTER TABLE "make_agreement" DISABLE TRIGGER USER;
ALTER TABLE "make_agreement" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "make_agreement" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'agreementUpload';
INSERT INTO "make_agreement" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'agreementUpload' AND NOT EXISTS (SELECT 1 FROM "make_agreement" t WHERE t.case_step_id = cs.id);
ALTER TABLE "make_agreement" DROP COLUMN case_step_id;
ALTER TABLE "make_agreement" ENABLE TRIGGER USER;
ALTER TABLE "make_agreement" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "make_agreement_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "make_agreement_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "make_agreement_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "make_agreement_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "make_agreement_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "make_agreement_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "make_agreement_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "make_agreement_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "make_agreement_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "make_agreement_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "make_agreement_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "make_agreement_actual_planned_idx" ON "make_agreement" (actual_date, planned_date);
CREATE TRIGGER "make_agreement_version" BEFORE UPDATE ON "make_agreement" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "make_agreement_hold" BEFORE INSERT OR UPDATE ON "make_agreement" FOR EACH ROW EXECUTE FUNCTION check_page_hold('agreementUpload');

-- ===== siteSurvey -> survey_list
ALTER TABLE "survey_list" DISABLE TRIGGER USER;
ALTER TABLE "survey_list" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "survey_list" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'siteSurvey';
INSERT INTO "survey_list" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'siteSurvey' AND NOT EXISTS (SELECT 1 FROM "survey_list" t WHERE t.case_step_id = cs.id);
ALTER TABLE "survey_list" DROP COLUMN case_step_id;
ALTER TABLE "survey_list" ENABLE TRIGGER USER;
ALTER TABLE "survey_list" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "survey_list_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "survey_list_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "survey_list_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "survey_list_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "survey_list_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "survey_list_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "survey_list_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "survey_list_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "survey_list_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "survey_list_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "survey_list_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "survey_list_actual_planned_idx" ON "survey_list" (actual_date, planned_date);
CREATE TRIGGER "survey_list_version" BEFORE UPDATE ON "survey_list" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "survey_list_hold" BEFORE INSERT OR UPDATE ON "survey_list" FOR EACH ROW EXECUTE FUNCTION check_page_hold('siteSurvey');

-- ===== paymentWorkStart -> payment_work_start
ALTER TABLE "payment_work_start" DISABLE TRIGGER USER;
ALTER TABLE "payment_work_start" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "payment_work_start" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'paymentWorkStart';
INSERT INTO "payment_work_start" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'paymentWorkStart' AND NOT EXISTS (SELECT 1 FROM "payment_work_start" t WHERE t.case_step_id = cs.id);
ALTER TABLE "payment_work_start" DROP COLUMN case_step_id;
ALTER TABLE "payment_work_start" ENABLE TRIGGER USER;
ALTER TABLE "payment_work_start" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "payment_work_start_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "payment_work_start_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "payment_work_start_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "payment_work_start_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "payment_work_start_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "payment_work_start_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "payment_work_start_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "payment_work_start_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "payment_work_start_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "payment_work_start_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "payment_work_start_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "payment_work_start_actual_planned_idx" ON "payment_work_start" (actual_date, planned_date);
CREATE TRIGGER "payment_work_start_version" BEFORE UPDATE ON "payment_work_start" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "payment_work_start_hold" BEFORE INSERT OR UPDATE ON "payment_work_start" FOR EACH ROW EXECUTE FUNCTION check_page_hold('paymentWorkStart');

-- ===== janSamarth -> jansamarth
ALTER TABLE "jansamarth" DISABLE TRIGGER USER;
ALTER TABLE "jansamarth" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "jansamarth" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'janSamarth';
INSERT INTO "jansamarth" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'janSamarth' AND NOT EXISTS (SELECT 1 FROM "jansamarth" t WHERE t.case_step_id = cs.id);
ALTER TABLE "jansamarth" DROP COLUMN case_step_id;
ALTER TABLE "jansamarth" ENABLE TRIGGER USER;
ALTER TABLE "jansamarth" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "jansamarth_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "jansamarth_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "jansamarth_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "jansamarth_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "jansamarth_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "jansamarth_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "jansamarth_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "jansamarth_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "jansamarth_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "jansamarth_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "jansamarth_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "jansamarth_actual_planned_idx" ON "jansamarth" (actual_date, planned_date);
CREATE TRIGGER "jansamarth_version" BEFORE UPDATE ON "jansamarth" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "jansamarth_hold" BEFORE INSERT OR UPDATE ON "jansamarth" FOR EACH ROW EXECUTE FUNCTION check_page_hold('janSamarth');

-- ===== bankFileReady -> bank_file_ready
ALTER TABLE "bank_file_ready" DISABLE TRIGGER USER;
ALTER TABLE "bank_file_ready" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "bank_file_ready" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'bankFileReady';
INSERT INTO "bank_file_ready" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'bankFileReady' AND NOT EXISTS (SELECT 1 FROM "bank_file_ready" t WHERE t.case_step_id = cs.id);
ALTER TABLE "bank_file_ready" DROP COLUMN case_step_id;
ALTER TABLE "bank_file_ready" ENABLE TRIGGER USER;
ALTER TABLE "bank_file_ready" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "bank_file_ready_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "bank_file_ready_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "bank_file_ready_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "bank_file_ready_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "bank_file_ready_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "bank_file_ready_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "bank_file_ready_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "bank_file_ready_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "bank_file_ready_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "bank_file_ready_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "bank_file_ready_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "bank_file_ready_actual_planned_idx" ON "bank_file_ready" (actual_date, planned_date);
CREATE TRIGGER "bank_file_ready_version" BEFORE UPDATE ON "bank_file_ready" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "bank_file_ready_hold" BEFORE INSERT OR UPDATE ON "bank_file_ready" FOR EACH ROW EXECUTE FUNCTION check_page_hold('bankFileReady');

-- ===== fileSubmission -> file_submission
ALTER TABLE "file_submission" DISABLE TRIGGER USER;
ALTER TABLE "file_submission" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "file_submission" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'fileSubmission';
INSERT INTO "file_submission" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'fileSubmission' AND NOT EXISTS (SELECT 1 FROM "file_submission" t WHERE t.case_step_id = cs.id);
ALTER TABLE "file_submission" DROP COLUMN case_step_id;
ALTER TABLE "file_submission" ENABLE TRIGGER USER;
ALTER TABLE "file_submission" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "file_submission_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "file_submission_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "file_submission_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "file_submission_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "file_submission_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "file_submission_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "file_submission_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "file_submission_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "file_submission_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "file_submission_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "file_submission_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "file_submission_actual_planned_idx" ON "file_submission" (actual_date, planned_date);
CREATE TRIGGER "file_submission_version" BEFORE UPDATE ON "file_submission" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "file_submission_hold" BEFORE INSERT OR UPDATE ON "file_submission" FOR EACH ROW EXECUTE FUNCTION check_page_hold('fileSubmission');

-- ===== loanIssue -> phs_loan_decision
ALTER TABLE "phs_loan_decision" DISABLE TRIGGER USER;
ALTER TABLE "phs_loan_decision" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "phs_loan_decision" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'loanIssue';
INSERT INTO "phs_loan_decision" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'loanIssue' AND NOT EXISTS (SELECT 1 FROM "phs_loan_decision" t WHERE t.case_step_id = cs.id);
ALTER TABLE "phs_loan_decision" DROP COLUMN case_step_id;
ALTER TABLE "phs_loan_decision" ENABLE TRIGGER USER;
ALTER TABLE "phs_loan_decision" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "phs_loan_decision_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "phs_loan_decision_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "phs_loan_decision_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "phs_loan_decision_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "phs_loan_decision_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "phs_loan_decision_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "phs_loan_decision_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "phs_loan_decision_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "phs_loan_decision_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "phs_loan_decision_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "phs_loan_decision_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "phs_loan_decision_actual_planned_idx" ON "phs_loan_decision" (actual_date, planned_date);
CREATE TRIGGER "phs_loan_decision_version" BEFORE UPDATE ON "phs_loan_decision" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "phs_loan_decision_hold" BEFORE INSERT OR UPDATE ON "phs_loan_decision" FOR EACH ROW EXECUTE FUNCTION check_page_hold('loanIssue');

-- ===== firstInstallment -> bank_70_percent
ALTER TABLE "bank_70_percent" DISABLE TRIGGER USER;
ALTER TABLE "bank_70_percent" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "bank_70_percent" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'firstInstallment';
INSERT INTO "bank_70_percent" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'firstInstallment' AND NOT EXISTS (SELECT 1 FROM "bank_70_percent" t WHERE t.case_step_id = cs.id);
ALTER TABLE "bank_70_percent" DROP COLUMN case_step_id;
ALTER TABLE "bank_70_percent" ENABLE TRIGGER USER;
ALTER TABLE "bank_70_percent" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "bank_70_percent_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "bank_70_percent_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "bank_70_percent_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "bank_70_percent_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "bank_70_percent_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "bank_70_percent_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "bank_70_percent_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "bank_70_percent_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "bank_70_percent_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "bank_70_percent_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "bank_70_percent_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "bank_70_percent_actual_planned_idx" ON "bank_70_percent" (actual_date, planned_date);
CREATE TRIGGER "bank_70_percent_version" BEFORE UPDATE ON "bank_70_percent" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "bank_70_percent_hold" BEFORE INSERT OR UPDATE ON "bank_70_percent" FOR EACH ROW EXECUTE FUNCTION check_page_hold('firstInstallment');

-- ===== receiveDp -> down_payment
ALTER TABLE "down_payment" DISABLE TRIGGER USER;
ALTER TABLE "down_payment" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "down_payment" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'receiveDp';
INSERT INTO "down_payment" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'receiveDp' AND NOT EXISTS (SELECT 1 FROM "down_payment" t WHERE t.case_step_id = cs.id);
ALTER TABLE "down_payment" DROP COLUMN case_step_id;
ALTER TABLE "down_payment" ENABLE TRIGGER USER;
ALTER TABLE "down_payment" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "down_payment_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "down_payment_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "down_payment_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "down_payment_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "down_payment_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "down_payment_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "down_payment_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "down_payment_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "down_payment_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "down_payment_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "down_payment_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "down_payment_actual_planned_idx" ON "down_payment" (actual_date, planned_date);
CREATE TRIGGER "down_payment_version" BEFORE UPDATE ON "down_payment" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "down_payment_hold" BEFORE INSERT OR UPDATE ON "down_payment" FOR EACH ROW EXECUTE FUNCTION check_page_hold('receiveDp');

-- ===== cashPaymentReceived -> 90_percent_payment_received
ALTER TABLE "90_percent_payment_received" DISABLE TRIGGER USER;
ALTER TABLE "90_percent_payment_received" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "90_percent_payment_received" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'cashPaymentReceived';
INSERT INTO "90_percent_payment_received" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'cashPaymentReceived' AND NOT EXISTS (SELECT 1 FROM "90_percent_payment_received" t WHERE t.case_step_id = cs.id);
ALTER TABLE "90_percent_payment_received" DROP COLUMN case_step_id;
ALTER TABLE "90_percent_payment_received" ENABLE TRIGGER USER;
ALTER TABLE "90_percent_payment_received" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "90_percent_payment_received_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "90_percent_payment_received_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "90_percent_payment_received_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "90_percent_payment_received_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "90_percent_payment_received_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "90_percent_payment_received_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "90_percent_payment_received_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "90_percent_payment_received_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "90_percent_payment_received_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "90_percent_payment_received_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "90_percent_payment_received_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "90_percent_payment_received_actual_planned_idx" ON "90_percent_payment_received" (actual_date, planned_date);
CREATE TRIGGER "90_percent_payment_received_version" BEFORE UPDATE ON "90_percent_payment_received" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "90_percent_payment_received_hold" BEFORE INSERT OR UPDATE ON "90_percent_payment_received" FOR EACH ROW EXECUTE FUNCTION check_page_hold('cashPaymentReceived');

-- ===== cashApproval -> check_for_approval
ALTER TABLE "check_for_approval" DISABLE TRIGGER USER;
ALTER TABLE "check_for_approval" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "check_for_approval" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'cashApproval';
INSERT INTO "check_for_approval" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'cashApproval' AND NOT EXISTS (SELECT 1 FROM "check_for_approval" t WHERE t.case_step_id = cs.id);
ALTER TABLE "check_for_approval" DROP COLUMN case_step_id;
ALTER TABLE "check_for_approval" ENABLE TRIGGER USER;
ALTER TABLE "check_for_approval" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "check_for_approval_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "check_for_approval_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "check_for_approval_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "check_for_approval_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "check_for_approval_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "check_for_approval_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "check_for_approval_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "check_for_approval_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "check_for_approval_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "check_for_approval_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "check_for_approval_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "check_for_approval_actual_planned_idx" ON "check_for_approval" (actual_date, planned_date);
CREATE TRIGGER "check_for_approval_version" BEFORE UPDATE ON "check_for_approval" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "check_for_approval_hold" BEFORE INSERT OR UPDATE ON "check_for_approval" FOR EACH ROW EXECUTE FUNCTION check_page_hold('cashApproval');

-- ===== subsidyChequeReady -> subsidy_cheque_docs
ALTER TABLE "subsidy_cheque_docs" DISABLE TRIGGER USER;
ALTER TABLE "subsidy_cheque_docs" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "subsidy_cheque_docs" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'subsidyChequeReady';
INSERT INTO "subsidy_cheque_docs" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'subsidyChequeReady' AND NOT EXISTS (SELECT 1 FROM "subsidy_cheque_docs" t WHERE t.case_step_id = cs.id);
ALTER TABLE "subsidy_cheque_docs" DROP COLUMN case_step_id;
ALTER TABLE "subsidy_cheque_docs" ENABLE TRIGGER USER;
ALTER TABLE "subsidy_cheque_docs" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "subsidy_cheque_docs_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "subsidy_cheque_docs_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "subsidy_cheque_docs_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "subsidy_cheque_docs_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "subsidy_cheque_docs_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "subsidy_cheque_docs_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "subsidy_cheque_docs_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "subsidy_cheque_docs_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "subsidy_cheque_docs_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "subsidy_cheque_docs_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "subsidy_cheque_docs_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "subsidy_cheque_docs_actual_planned_idx" ON "subsidy_cheque_docs" (actual_date, planned_date);
CREATE TRIGGER "subsidy_cheque_docs_version" BEFORE UPDATE ON "subsidy_cheque_docs" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "subsidy_cheque_docs_hold" BEFORE INSERT OR UPDATE ON "subsidy_cheque_docs" FOR EACH ROW EXECUTE FUNCTION check_page_hold('subsidyChequeReady');

-- ===== cashReceipt -> accounts_cash_receipt
ALTER TABLE "accounts_cash_receipt" DISABLE TRIGGER USER;
ALTER TABLE "accounts_cash_receipt" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "accounts_cash_receipt" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'cashReceipt';
INSERT INTO "accounts_cash_receipt" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'cashReceipt' AND NOT EXISTS (SELECT 1 FROM "accounts_cash_receipt" t WHERE t.case_step_id = cs.id);
ALTER TABLE "accounts_cash_receipt" DROP COLUMN case_step_id;
ALTER TABLE "accounts_cash_receipt" ENABLE TRIGGER USER;
ALTER TABLE "accounts_cash_receipt" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "accounts_cash_receipt_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "accounts_cash_receipt_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "accounts_cash_receipt_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "accounts_cash_receipt_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "accounts_cash_receipt_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "accounts_cash_receipt_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "accounts_cash_receipt_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "accounts_cash_receipt_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "accounts_cash_receipt_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "accounts_cash_receipt_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "accounts_cash_receipt_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "accounts_cash_receipt_actual_planned_idx" ON "accounts_cash_receipt" (actual_date, planned_date);
CREATE TRIGGER "accounts_cash_receipt_version" BEFORE UPDATE ON "accounts_cash_receipt" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "accounts_cash_receipt_hold" BEFORE INSERT OR UPDATE ON "accounts_cash_receipt" FOR EACH ROW EXECUTE FUNCTION check_page_hold('cashReceipt');

-- ===== dispatch -> dispatch
ALTER TABLE "dispatch" DISABLE TRIGGER USER;
ALTER TABLE "dispatch" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "dispatch" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'dispatch';
INSERT INTO "dispatch" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'dispatch' AND NOT EXISTS (SELECT 1 FROM "dispatch" t WHERE t.case_step_id = cs.id);
ALTER TABLE "dispatch" DROP COLUMN case_step_id;
ALTER TABLE "dispatch" ENABLE TRIGGER USER;
ALTER TABLE "dispatch" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "dispatch_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "dispatch_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "dispatch_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "dispatch_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "dispatch_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "dispatch_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "dispatch_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "dispatch_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "dispatch_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "dispatch_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "dispatch_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "dispatch_actual_planned_idx" ON "dispatch" (actual_date, planned_date);
CREATE TRIGGER "dispatch_version" BEFORE UPDATE ON "dispatch" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "dispatch_hold" BEFORE INSERT OR UPDATE ON "dispatch" FOR EACH ROW EXECUTE FUNCTION check_page_hold('dispatch');

-- ===== assignInstaller -> assign_installer
ALTER TABLE "assign_installer" DISABLE TRIGGER USER;
ALTER TABLE "assign_installer" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "assign_installer" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'assignInstaller';
INSERT INTO "assign_installer" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'assignInstaller' AND NOT EXISTS (SELECT 1 FROM "assign_installer" t WHERE t.case_step_id = cs.id);
ALTER TABLE "assign_installer" DROP COLUMN case_step_id;
ALTER TABLE "assign_installer" ENABLE TRIGGER USER;
ALTER TABLE "assign_installer" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "assign_installer_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "assign_installer_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "assign_installer_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "assign_installer_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "assign_installer_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "assign_installer_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "assign_installer_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "assign_installer_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "assign_installer_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "assign_installer_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "assign_installer_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "assign_installer_actual_planned_idx" ON "assign_installer" (actual_date, planned_date);
CREATE TRIGGER "assign_installer_version" BEFORE UPDATE ON "assign_installer" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "assign_installer_hold" BEFORE INSERT OR UPDATE ON "assign_installer" FOR EACH ROW EXECUTE FUNCTION check_page_hold('assignInstaller');

-- ===== installationComplete -> installation_pending
ALTER TABLE "installation_pending" DISABLE TRIGGER USER;
ALTER TABLE "installation_pending" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "installation_pending" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'installationComplete';
INSERT INTO "installation_pending" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'installationComplete' AND NOT EXISTS (SELECT 1 FROM "installation_pending" t WHERE t.case_step_id = cs.id);
ALTER TABLE "installation_pending" DROP COLUMN case_step_id;
ALTER TABLE "installation_pending" ENABLE TRIGGER USER;
ALTER TABLE "installation_pending" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "installation_pending_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "installation_pending_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "installation_pending_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "installation_pending_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "installation_pending_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "installation_pending_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "installation_pending_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "installation_pending_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "installation_pending_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "installation_pending_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "installation_pending_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "installation_pending_actual_planned_idx" ON "installation_pending" (actual_date, planned_date);
CREATE TRIGGER "installation_pending_version" BEFORE UPDATE ON "installation_pending" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "installation_pending_hold" BEFORE INSERT OR UPDATE ON "installation_pending" FOR EACH ROW EXECUTE FUNCTION check_page_hold('installationComplete');

-- ===== billDcr -> bill_dcr
ALTER TABLE "bill_dcr" DISABLE TRIGGER USER;
ALTER TABLE "bill_dcr" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "bill_dcr" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'billDcr';
INSERT INTO "bill_dcr" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'billDcr' AND NOT EXISTS (SELECT 1 FROM "bill_dcr" t WHERE t.case_step_id = cs.id);
ALTER TABLE "bill_dcr" DROP COLUMN case_step_id;
ALTER TABLE "bill_dcr" ENABLE TRIGGER USER;
ALTER TABLE "bill_dcr" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "bill_dcr_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "bill_dcr_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "bill_dcr_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "bill_dcr_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "bill_dcr_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "bill_dcr_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "bill_dcr_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "bill_dcr_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "bill_dcr_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "bill_dcr_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "bill_dcr_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "bill_dcr_actual_planned_idx" ON "bill_dcr" (actual_date, planned_date);
CREATE TRIGGER "bill_dcr_version" BEFORE UPDATE ON "bill_dcr" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "bill_dcr_hold" BEFORE INSERT OR UPDATE ON "bill_dcr" FOR EACH ROW EXECUTE FUNCTION check_page_hold('billDcr');

-- ===== portalInstallation -> portal_submission
ALTER TABLE "portal_submission" DISABLE TRIGGER USER;
ALTER TABLE "portal_submission" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "portal_submission" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'portalInstallation';
INSERT INTO "portal_submission" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'portalInstallation' AND NOT EXISTS (SELECT 1 FROM "portal_submission" t WHERE t.case_step_id = cs.id);
ALTER TABLE "portal_submission" DROP COLUMN case_step_id;
ALTER TABLE "portal_submission" ENABLE TRIGGER USER;
ALTER TABLE "portal_submission" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "portal_submission_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "portal_submission_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "portal_submission_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "portal_submission_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "portal_submission_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "portal_submission_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "portal_submission_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "portal_submission_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "portal_submission_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "portal_submission_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "portal_submission_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "portal_submission_actual_planned_idx" ON "portal_submission" (actual_date, planned_date);
CREATE TRIGGER "portal_submission_version" BEFORE UPDATE ON "portal_submission" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "portal_submission_hold" BEFORE INSERT OR UPDATE ON "portal_submission" FOR EACH ROW EXECUTE FUNCTION check_page_hold('portalInstallation');

-- ===== inspectionFile -> inspection_filing
ALTER TABLE "inspection_filing" DISABLE TRIGGER USER;
ALTER TABLE "inspection_filing" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "inspection_filing" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'inspectionFile';
INSERT INTO "inspection_filing" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'inspectionFile' AND NOT EXISTS (SELECT 1 FROM "inspection_filing" t WHERE t.case_step_id = cs.id);
ALTER TABLE "inspection_filing" DROP COLUMN case_step_id;
ALTER TABLE "inspection_filing" ENABLE TRIGGER USER;
ALTER TABLE "inspection_filing" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "inspection_filing_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "inspection_filing_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "inspection_filing_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "inspection_filing_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "inspection_filing_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "inspection_filing_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "inspection_filing_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "inspection_filing_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "inspection_filing_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "inspection_filing_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "inspection_filing_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "inspection_filing_actual_planned_idx" ON "inspection_filing" (actual_date, planned_date);
CREATE TRIGGER "inspection_filing_version" BEFORE UPDATE ON "inspection_filing" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "inspection_filing_hold" BEFORE INSERT OR UPDATE ON "inspection_filing" FOR EACH ROW EXECUTE FUNCTION check_page_hold('inspectionFile');

-- ===== meterInspection -> meter_installation
ALTER TABLE "meter_installation" DISABLE TRIGGER USER;
ALTER TABLE "meter_installation" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "meter_installation" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'meterInspection';
INSERT INTO "meter_installation" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'meterInspection' AND NOT EXISTS (SELECT 1 FROM "meter_installation" t WHERE t.case_step_id = cs.id);
ALTER TABLE "meter_installation" DROP COLUMN case_step_id;
ALTER TABLE "meter_installation" ENABLE TRIGGER USER;
ALTER TABLE "meter_installation" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "meter_installation_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "meter_installation_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "meter_installation_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "meter_installation_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "meter_installation_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "meter_installation_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "meter_installation_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "meter_installation_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "meter_installation_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "meter_installation_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "meter_installation_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "meter_installation_actual_planned_idx" ON "meter_installation" (actual_date, planned_date);
CREATE TRIGGER "meter_installation_version" BEFORE UPDATE ON "meter_installation" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "meter_installation_hold" BEFORE INSERT OR UPDATE ON "meter_installation" FOR EACH ROW EXECUTE FUNCTION check_page_hold('meterInspection');

-- ===== jeInspection -> je_site_inspection
ALTER TABLE "je_site_inspection" DISABLE TRIGGER USER;
ALTER TABLE "je_site_inspection" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "je_site_inspection" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'jeInspection';
INSERT INTO "je_site_inspection" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'jeInspection' AND NOT EXISTS (SELECT 1 FROM "je_site_inspection" t WHERE t.case_step_id = cs.id);
ALTER TABLE "je_site_inspection" DROP COLUMN case_step_id;
ALTER TABLE "je_site_inspection" ENABLE TRIGGER USER;
ALTER TABLE "je_site_inspection" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "je_site_inspection_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "je_site_inspection_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "je_site_inspection_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "je_site_inspection_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "je_site_inspection_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "je_site_inspection_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "je_site_inspection_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "je_site_inspection_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "je_site_inspection_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "je_site_inspection_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "je_site_inspection_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "je_site_inspection_actual_planned_idx" ON "je_site_inspection" (actual_date, planned_date);
CREATE TRIGGER "je_site_inspection_version" BEFORE UPDATE ON "je_site_inspection" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "je_site_inspection_hold" BEFORE INSERT OR UPDATE ON "je_site_inspection" FOR EACH ROW EXECUTE FUNCTION check_page_hold('jeInspection');

-- ===== generationWifi -> plant_commissioning
ALTER TABLE "plant_commissioning" DISABLE TRIGGER USER;
ALTER TABLE "plant_commissioning" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "plant_commissioning" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'generationWifi';
INSERT INTO "plant_commissioning" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'generationWifi' AND NOT EXISTS (SELECT 1 FROM "plant_commissioning" t WHERE t.case_step_id = cs.id);
ALTER TABLE "plant_commissioning" DROP COLUMN case_step_id;
ALTER TABLE "plant_commissioning" ENABLE TRIGGER USER;
ALTER TABLE "plant_commissioning" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "plant_commissioning_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "plant_commissioning_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "plant_commissioning_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "plant_commissioning_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "plant_commissioning_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "plant_commissioning_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "plant_commissioning_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "plant_commissioning_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "plant_commissioning_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "plant_commissioning_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "plant_commissioning_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "plant_commissioning_actual_planned_idx" ON "plant_commissioning" (actual_date, planned_date);
CREATE TRIGGER "plant_commissioning_version" BEFORE UPDATE ON "plant_commissioning" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "plant_commissioning_hold" BEFORE INSERT OR UPDATE ON "plant_commissioning" FOR EACH ROW EXECUTE FUNCTION check_page_hold('generationWifi');

-- ===== portalInspectionApproval -> portal_approval
ALTER TABLE "portal_approval" DISABLE TRIGGER USER;
ALTER TABLE "portal_approval" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "portal_approval" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'portalInspectionApproval';
INSERT INTO "portal_approval" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'portalInspectionApproval' AND NOT EXISTS (SELECT 1 FROM "portal_approval" t WHERE t.case_step_id = cs.id);
ALTER TABLE "portal_approval" DROP COLUMN case_step_id;
ALTER TABLE "portal_approval" ENABLE TRIGGER USER;
ALTER TABLE "portal_approval" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "portal_approval_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "portal_approval_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "portal_approval_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "portal_approval_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "portal_approval_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "portal_approval_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "portal_approval_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "portal_approval_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "portal_approval_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "portal_approval_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "portal_approval_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "portal_approval_actual_planned_idx" ON "portal_approval" (actual_date, planned_date);
CREATE TRIGGER "portal_approval_version" BEFORE UPDATE ON "portal_approval" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "portal_approval_hold" BEFORE INSERT OR UPDATE ON "portal_approval" FOR EACH ROW EXECUTE FUNCTION check_page_hold('portalInspectionApproval');

-- ===== finalBankFile -> final_30_percent_file
ALTER TABLE "final_30_percent_file" DISABLE TRIGGER USER;
ALTER TABLE "final_30_percent_file" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "final_30_percent_file" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'finalBankFile';
INSERT INTO "final_30_percent_file" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'finalBankFile' AND NOT EXISTS (SELECT 1 FROM "final_30_percent_file" t WHERE t.case_step_id = cs.id);
ALTER TABLE "final_30_percent_file" DROP COLUMN case_step_id;
ALTER TABLE "final_30_percent_file" ENABLE TRIGGER USER;
ALTER TABLE "final_30_percent_file" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "final_30_percent_file_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "final_30_percent_file_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "final_30_percent_file_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "final_30_percent_file_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "final_30_percent_file_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "final_30_percent_file_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "final_30_percent_file_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "final_30_percent_file_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "final_30_percent_file_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "final_30_percent_file_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "final_30_percent_file_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "final_30_percent_file_actual_planned_idx" ON "final_30_percent_file" (actual_date, planned_date);
CREATE TRIGGER "final_30_percent_file_version" BEFORE UPDATE ON "final_30_percent_file" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "final_30_percent_file_hold" BEFORE INSERT OR UPDATE ON "final_30_percent_file" FOR EACH ROW EXECUTE FUNCTION check_page_hold('finalBankFile');

-- ===== finalBankPayment -> final_30_percent_received
ALTER TABLE "final_30_percent_received" DISABLE TRIGGER USER;
ALTER TABLE "final_30_percent_received" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "final_30_percent_received" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'finalBankPayment';
INSERT INTO "final_30_percent_received" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'finalBankPayment' AND NOT EXISTS (SELECT 1 FROM "final_30_percent_received" t WHERE t.case_step_id = cs.id);
ALTER TABLE "final_30_percent_received" DROP COLUMN case_step_id;
ALTER TABLE "final_30_percent_received" ENABLE TRIGGER USER;
ALTER TABLE "final_30_percent_received" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "final_30_percent_received_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "final_30_percent_received_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "final_30_percent_received_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "final_30_percent_received_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "final_30_percent_received_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "final_30_percent_received_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "final_30_percent_received_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "final_30_percent_received_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "final_30_percent_received_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "final_30_percent_received_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "final_30_percent_received_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "final_30_percent_received_actual_planned_idx" ON "final_30_percent_received" (actual_date, planned_date);
CREATE TRIGGER "final_30_percent_received_version" BEFORE UPDATE ON "final_30_percent_received" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "final_30_percent_received_hold" BEFORE INSERT OR UPDATE ON "final_30_percent_received" FOR EACH ROW EXECUTE FUNCTION check_page_hold('finalBankPayment');

-- ===== subsidyRedeem -> subsidy_redeem
ALTER TABLE "subsidy_redeem" DISABLE TRIGGER USER;
ALTER TABLE "subsidy_redeem" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "subsidy_redeem" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'subsidyRedeem';
INSERT INTO "subsidy_redeem" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'subsidyRedeem' AND NOT EXISTS (SELECT 1 FROM "subsidy_redeem" t WHERE t.case_step_id = cs.id);
ALTER TABLE "subsidy_redeem" DROP COLUMN case_step_id;
ALTER TABLE "subsidy_redeem" ENABLE TRIGGER USER;
ALTER TABLE "subsidy_redeem" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "subsidy_redeem_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "subsidy_redeem_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "subsidy_redeem_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "subsidy_redeem_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "subsidy_redeem_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "subsidy_redeem_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "subsidy_redeem_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "subsidy_redeem_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "subsidy_redeem_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "subsidy_redeem_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "subsidy_redeem_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "subsidy_redeem_actual_planned_idx" ON "subsidy_redeem" (actual_date, planned_date);
CREATE TRIGGER "subsidy_redeem_version" BEFORE UPDATE ON "subsidy_redeem" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "subsidy_redeem_hold" BEFORE INSERT OR UPDATE ON "subsidy_redeem" FOR EACH ROW EXECUTE FUNCTION check_page_hold('subsidyRedeem');

-- ===== subsidyDisbursal -> subsidy_disbursal
ALTER TABLE "subsidy_disbursal" DISABLE TRIGGER USER;
ALTER TABLE "subsidy_disbursal" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "subsidy_disbursal" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'subsidyDisbursal';
INSERT INTO "subsidy_disbursal" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'subsidyDisbursal' AND NOT EXISTS (SELECT 1 FROM "subsidy_disbursal" t WHERE t.case_step_id = cs.id);
ALTER TABLE "subsidy_disbursal" DROP COLUMN case_step_id;
ALTER TABLE "subsidy_disbursal" ENABLE TRIGGER USER;
ALTER TABLE "subsidy_disbursal" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "subsidy_disbursal_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "subsidy_disbursal_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "subsidy_disbursal_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "subsidy_disbursal_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "subsidy_disbursal_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "subsidy_disbursal_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "subsidy_disbursal_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "subsidy_disbursal_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "subsidy_disbursal_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "subsidy_disbursal_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "subsidy_disbursal_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "subsidy_disbursal_actual_planned_idx" ON "subsidy_disbursal" (actual_date, planned_date);
CREATE TRIGGER "subsidy_disbursal_version" BEFORE UPDATE ON "subsidy_disbursal" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "subsidy_disbursal_hold" BEFORE INSERT OR UPDATE ON "subsidy_disbursal" FOR EACH ROW EXECUTE FUNCTION check_page_hold('subsidyDisbursal');

-- ===== chequeDeposit -> cheque_deposit
ALTER TABLE "cheque_deposit" DISABLE TRIGGER USER;
ALTER TABLE "cheque_deposit" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "cheque_deposit" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'chequeDeposit';
INSERT INTO "cheque_deposit" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'chequeDeposit' AND NOT EXISTS (SELECT 1 FROM "cheque_deposit" t WHERE t.case_step_id = cs.id);
ALTER TABLE "cheque_deposit" DROP COLUMN case_step_id;
ALTER TABLE "cheque_deposit" ENABLE TRIGGER USER;
ALTER TABLE "cheque_deposit" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "cheque_deposit_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "cheque_deposit_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "cheque_deposit_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "cheque_deposit_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "cheque_deposit_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "cheque_deposit_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "cheque_deposit_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "cheque_deposit_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "cheque_deposit_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "cheque_deposit_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "cheque_deposit_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "cheque_deposit_actual_planned_idx" ON "cheque_deposit" (actual_date, planned_date);
CREATE TRIGGER "cheque_deposit_version" BEFORE UPDATE ON "cheque_deposit" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "cheque_deposit_hold" BEFORE INSERT OR UPDATE ON "cheque_deposit" FOR EACH ROW EXECUTE FUNCTION check_page_hold('chequeDeposit');

-- ===== balanceClearance -> balance_clearance
ALTER TABLE "balance_clearance" DISABLE TRIGGER USER;
ALTER TABLE "balance_clearance" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "balance_clearance" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'balanceClearance';
INSERT INTO "balance_clearance" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'balanceClearance' AND NOT EXISTS (SELECT 1 FROM "balance_clearance" t WHERE t.case_step_id = cs.id);
ALTER TABLE "balance_clearance" DROP COLUMN case_step_id;
ALTER TABLE "balance_clearance" ENABLE TRIGGER USER;
ALTER TABLE "balance_clearance" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "balance_clearance_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "balance_clearance_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "balance_clearance_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "balance_clearance_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "balance_clearance_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "balance_clearance_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "balance_clearance_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "balance_clearance_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "balance_clearance_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "balance_clearance_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "balance_clearance_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "balance_clearance_actual_planned_idx" ON "balance_clearance" (actual_date, planned_date);
CREATE TRIGGER "balance_clearance_version" BEFORE UPDATE ON "balance_clearance" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "balance_clearance_hold" BEFORE INSERT OR UPDATE ON "balance_clearance" FOR EACH ROW EXECUTE FUNCTION check_page_hold('balanceClearance');

-- ===== warranty -> warranty_handover
ALTER TABLE "warranty_handover" DISABLE TRIGGER USER;
ALTER TABLE "warranty_handover" ADD COLUMN case_id text, ADD COLUMN attempt integer NOT NULL DEFAULT 1, ADD COLUMN "timestamp" timestamptz(3) NOT NULL DEFAULT now(), ADD COLUMN planned_date timestamptz(3), ADD COLUMN actual_date timestamptz(3), ADD COLUMN closed_at timestamptz(3), ADD COLUMN hold_code text, ADD COLUMN hold_reason text, ADD COLUMN retry_date date, ADD COLUMN work_status text, ADD COLUMN remark text, ADD COLUMN submitted_by text, ADD COLUMN extra jsonb, ADD COLUMN version integer NOT NULL DEFAULT 1;
UPDATE "warranty_handover" t SET "case_id" = cs."case_id", "attempt" = cs."attempt", "timestamp" = cs."timestamp", "planned_date" = cs."planned_date", "actual_date" = cs."actual_date", "closed_at" = cs."closed_at", "hold_code" = cs."hold_code", "hold_reason" = cs."hold_reason", "retry_date" = cs."retry_date", "work_status" = cs."work_status", "remark" = cs."remark", "submitted_by" = cs."submitted_by", "extra" = cs."extra", "version" = cs."version" FROM case_steps cs WHERE t.case_step_id = cs.id AND cs.step_key = 'warranty';
INSERT INTO "warranty_handover" (case_step_id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs.id, cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'warranty' AND NOT EXISTS (SELECT 1 FROM "warranty_handover" t WHERE t.case_step_id = cs.id);
ALTER TABLE "warranty_handover" DROP COLUMN case_step_id;
ALTER TABLE "warranty_handover" ENABLE TRIGGER USER;
ALTER TABLE "warranty_handover" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "warranty_handover_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "warranty_handover_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "warranty_handover_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "warranty_handover_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "warranty_handover_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "warranty_handover_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "warranty_handover_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "warranty_handover_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "warranty_handover_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "warranty_handover_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "warranty_handover_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "warranty_handover_actual_planned_idx" ON "warranty_handover" (actual_date, planned_date);
CREATE TRIGGER "warranty_handover_version" BEFORE UPDATE ON "warranty_handover" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "warranty_handover_hold" BEFORE INSERT OR UPDATE ON "warranty_handover" FOR EACH ROW EXECUTE FUNCTION check_page_hold('warranty');

-- ===== cashAskPayment -> ask_90_percent_payment
CREATE TABLE "ask_90_percent_payment" (id serial PRIMARY KEY, case_id text, attempt integer NOT NULL DEFAULT 1, "timestamp" timestamptz(3) NOT NULL DEFAULT now(), planned_date timestamptz(3), actual_date timestamptz(3), closed_at timestamptz(3), hold_code text, hold_reason text, retry_date date, work_status text, remark text, submitted_by text, extra jsonb, version integer NOT NULL DEFAULT 1);
INSERT INTO "ask_90_percent_payment" ("case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'cashAskPayment';
ALTER TABLE "ask_90_percent_payment" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "ask_90_percent_payment_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "ask_90_percent_payment_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "ask_90_percent_payment_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "ask_90_percent_payment_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "ask_90_percent_payment_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "ask_90_percent_payment_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "ask_90_percent_payment_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "ask_90_percent_payment_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "ask_90_percent_payment_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "ask_90_percent_payment_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "ask_90_percent_payment_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "ask_90_percent_payment_actual_planned_idx" ON "ask_90_percent_payment" (actual_date, planned_date);
CREATE TRIGGER "ask_90_percent_payment_version" BEFORE UPDATE ON "ask_90_percent_payment" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "ask_90_percent_payment_hold" BEFORE INSERT OR UPDATE ON "ask_90_percent_payment" FOR EACH ROW EXECUTE FUNCTION check_page_hold('cashAskPayment');
ALTER TABLE "ask_90_percent_payment" ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER "ask_90_percent_payment_audit" AFTER INSERT OR UPDATE OR DELETE ON "ask_90_percent_payment" FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON "ask_90_percent_payment" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON "ask_90_percent_payment" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "ask_90_percent_payment_id_seq" TO urjacon_runtime;

-- ===== tariffCheck -> tariff_code_check
CREATE TABLE "tariff_code_check" (id serial PRIMARY KEY, case_id text, attempt integer NOT NULL DEFAULT 1, "timestamp" timestamptz(3) NOT NULL DEFAULT now(), planned_date timestamptz(3), actual_date timestamptz(3), closed_at timestamptz(3), hold_code text, hold_reason text, retry_date date, work_status text, remark text, submitted_by text, extra jsonb, version integer NOT NULL DEFAULT 1);
INSERT INTO "tariff_code_check" ("case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version") SELECT cs."case_id", cs."attempt", cs."timestamp", cs."planned_date", cs."actual_date", cs."closed_at", cs."hold_code", cs."hold_reason", cs."retry_date", cs."work_status", cs."remark", cs."submitted_by", cs."extra", cs."version" FROM case_steps cs WHERE cs.step_key = 'tariffCheck';
ALTER TABLE "tariff_code_check" ALTER COLUMN case_id SET NOT NULL,
  ADD CONSTRAINT "tariff_code_check_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "tariff_code_check_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "tariff_code_check_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "tariff_code_check_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "tariff_code_check_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "tariff_code_check_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "tariff_code_check_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "tariff_code_check_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "tariff_code_check_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "tariff_code_check_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "tariff_code_check_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "tariff_code_check_actual_planned_idx" ON "tariff_code_check" (actual_date, planned_date);
CREATE TRIGGER "tariff_code_check_version" BEFORE UPDATE ON "tariff_code_check" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "tariff_code_check_hold" BEFORE INSERT OR UPDATE ON "tariff_code_check" FOR EACH ROW EXECUTE FUNCTION check_page_hold('tariffCheck');
ALTER TABLE "tariff_code_check" ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER "tariff_code_check_audit" AFTER INSERT OR UPDATE OR DELETE ON "tariff_code_check" FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON "tariff_code_check" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON "tariff_code_check" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "tariff_code_check_id_seq" TO urjacon_runtime;

-- Read-only view across the pages (visit columns only) for the dashboard / counts queries. A query for one page
-- (step_key = '...') is pruned by the planner to that page's own table.
CREATE VIEW case_visits WITH (security_invoker = true) AS
  SELECT 'documentReceive'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "document_receive"
  UNION ALL
  SELECT 'nameCheck'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "document_verification"
  UNION ALL
  SELECT 'login'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "login_pmsg"
  UNION ALL
  SELECT 'nameCorrection'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "name_correction"
  UNION ALL
  SELECT 'ownerChange'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "owner_change"
  UNION ALL
  SELECT 'agreementUpload'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "make_agreement"
  UNION ALL
  SELECT 'siteSurvey'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "survey_list"
  UNION ALL
  SELECT 'paymentWorkStart'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "payment_work_start"
  UNION ALL
  SELECT 'janSamarth'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "jansamarth"
  UNION ALL
  SELECT 'bankFileReady'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "bank_file_ready"
  UNION ALL
  SELECT 'fileSubmission'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "file_submission"
  UNION ALL
  SELECT 'loanIssue'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "phs_loan_decision"
  UNION ALL
  SELECT 'firstInstallment'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "bank_70_percent"
  UNION ALL
  SELECT 'receiveDp'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "down_payment"
  UNION ALL
  SELECT 'cashPaymentReceived'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "90_percent_payment_received"
  UNION ALL
  SELECT 'cashApproval'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "check_for_approval"
  UNION ALL
  SELECT 'subsidyChequeReady'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "subsidy_cheque_docs"
  UNION ALL
  SELECT 'cashReceipt'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "accounts_cash_receipt"
  UNION ALL
  SELECT 'dispatch'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "dispatch"
  UNION ALL
  SELECT 'assignInstaller'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "assign_installer"
  UNION ALL
  SELECT 'installationComplete'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "installation_pending"
  UNION ALL
  SELECT 'billDcr'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "bill_dcr"
  UNION ALL
  SELECT 'portalInstallation'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "portal_submission"
  UNION ALL
  SELECT 'inspectionFile'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "inspection_filing"
  UNION ALL
  SELECT 'meterInspection'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "meter_installation"
  UNION ALL
  SELECT 'jeInspection'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "je_site_inspection"
  UNION ALL
  SELECT 'generationWifi'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "plant_commissioning"
  UNION ALL
  SELECT 'portalInspectionApproval'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "portal_approval"
  UNION ALL
  SELECT 'finalBankFile'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "final_30_percent_file"
  UNION ALL
  SELECT 'finalBankPayment'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "final_30_percent_received"
  UNION ALL
  SELECT 'subsidyRedeem'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "subsidy_redeem"
  UNION ALL
  SELECT 'subsidyDisbursal'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "subsidy_disbursal"
  UNION ALL
  SELECT 'chequeDeposit'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "cheque_deposit"
  UNION ALL
  SELECT 'balanceClearance'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "balance_clearance"
  UNION ALL
  SELECT 'warranty'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "warranty_handover"
  UNION ALL
  SELECT 'cashAskPayment'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "ask_90_percent_payment"
  UNION ALL
  SELECT 'tariffCheck'::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "tariff_code_check";
GRANT SELECT ON case_visits TO urjacon_runtime;

-- FINALIZE (runs after the data was checked against case_steps)
ALTER TABLE attachments DROP COLUMN case_step_id;
ALTER TABLE case_steps RENAME TO case_steps_legacy_20261211;
-- cash_dispatch was merged into dispatch on 2026-12-10 (its rows were copied); the old table is dropped (JSON backup kept).
DROP TABLE cash_dispatch;
