-- Handover (step key: handover): a separate stage after Warranty. Mandatory files: Receipt, Warranty Documents, Consumer Agreement.
INSERT INTO steps (step_key, slug, label, group_name, sort_order, tat_days, can_hold)
VALUES ('handover', 'handover', 'Handover', 'CLOSURE', 43, 0, false)
ON CONFLICT (step_key) DO NOTHING;

CREATE TABLE "handover" (id serial PRIMARY KEY, case_id text NOT NULL, attempt integer NOT NULL DEFAULT 1, "timestamp" timestamptz(3) NOT NULL DEFAULT now(), planned_date timestamptz(3), actual_date timestamptz(3), closed_at timestamptz(3), hold_code text, hold_reason text, retry_date date, work_status text, remark text, submitted_by text, extra jsonb, version integer NOT NULL DEFAULT 1,
  receipt_files jsonb NOT NULL DEFAULT '[]', warranty_files jsonb NOT NULL DEFAULT '[]', consumer_agreement_files jsonb NOT NULL DEFAULT '[]');
ALTER TABLE "handover"
  ADD CONSTRAINT "handover_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "handover_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "handover_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "handover_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "handover_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "handover_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "handover_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "handover_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "handover_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "handover_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "handover_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "handover_actual_planned_idx" ON "handover" (actual_date, planned_date);
CREATE TRIGGER "handover_version" BEFORE UPDATE ON "handover" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "handover_hold" BEFORE INSERT OR UPDATE ON "handover" FOR EACH ROW EXECUTE FUNCTION check_page_hold('handover');
ALTER TABLE "handover" ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER "handover_audit" AFTER INSERT OR UPDATE OR DELETE ON "handover" FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON "handover" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON "handover" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "handover_id_seq" TO urjacon_runtime;

DO $$
DECLARE def text;
BEGIN
  SELECT rtrim(pg_get_viewdef('case_visits'::regclass), '; ' || chr(10)) INTO def;
  EXECUTE 'CREATE OR REPLACE VIEW case_visits WITH (security_invoker = true) AS ' || def ||
    ' UNION ALL SELECT ''handover''::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "handover"';
END $$;
