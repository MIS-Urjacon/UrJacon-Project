-- Make Reference (step key: makeReference): a new page for Odisha cases, opened after Dispatch and run in parallel with Assign Installer
-- (owner: Soniya). It has no fields of its own, only the visit columns, like Tariff Code Check. Nothing existing is changed.

INSERT INTO steps (step_key, slug, label, group_name, sort_order, tat_days, can_hold)
VALUES ('makeReference', 'make-reference', 'Make Reference', 'INSTALLATION', 41, 0, false)
ON CONFLICT (step_key) DO NOTHING;

CREATE TABLE "make_reference" (id serial PRIMARY KEY, case_id text NOT NULL, attempt integer NOT NULL DEFAULT 1, "timestamp" timestamptz(3) NOT NULL DEFAULT now(), planned_date timestamptz(3), actual_date timestamptz(3), closed_at timestamptz(3), hold_code text, hold_reason text, retry_date date, work_status text, remark text, submitted_by text, extra jsonb, version integer NOT NULL DEFAULT 1);
ALTER TABLE "make_reference"
  ADD CONSTRAINT "make_reference_case_id_fkey" FOREIGN KEY (case_id) REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ADD CONSTRAINT "make_reference_hold_code_fkey" FOREIGN KEY (hold_code) REFERENCES hold_codes(code) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT "make_reference_case_attempt_key" UNIQUE (case_id, attempt),
  ADD CONSTRAINT "make_reference_attempt_chk" CHECK (attempt >= 1),
  ADD CONSTRAINT "make_reference_version_chk" CHECK (version >= 1),
  ADD CONSTRAINT "make_reference_actual_after_arrival_chk" CHECK (actual_date >= "timestamp"),
  ADD CONSTRAINT "make_reference_closed_after_arrival_chk" CHECK (closed_at >= "timestamp"),
  ADD CONSTRAINT "make_reference_code_needs_reason_chk" CHECK (hold_code IS NULL OR hold_reason IS NOT NULL),
  ADD CONSTRAINT "make_reference_done_no_hold_chk" CHECK (actual_date IS NULL OR hold_reason IS NULL),
  ADD CONSTRAINT "make_reference_done_or_closed_chk" CHECK (actual_date IS NULL OR closed_at IS NULL),
  ADD CONSTRAINT "make_reference_work_status_chk" CHECK (work_status = ANY (ARRAY['Done'::text, 'Not Done'::text, 'Send For Approval'::text]));
CREATE INDEX "make_reference_actual_planned_idx" ON "make_reference" (actual_date, planned_date);
CREATE TRIGGER "make_reference_version" BEFORE UPDATE ON "make_reference" FOR EACH ROW EXECUTE FUNCTION bump_version();
CREATE TRIGGER "make_reference_hold" BEFORE INSERT OR UPDATE ON "make_reference" FOR EACH ROW EXECUTE FUNCTION check_page_hold('makeReference');
ALTER TABLE "make_reference" ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER "make_reference_audit" AFTER INSERT OR UPDATE OR DELETE ON "make_reference" FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON "make_reference" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON "make_reference" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "make_reference_id_seq" TO urjacon_runtime;

-- case_visits: the live definition plus one more branch for this page (grants stay).
DO $$
DECLARE def text;
BEGIN
  SELECT rtrim(pg_get_viewdef('case_visits'::regclass), '; ' || chr(10)) INTO def;
  EXECUTE 'CREATE OR REPLACE VIEW case_visits WITH (security_invoker = true) AS ' || def ||
    ' UNION ALL SELECT ''makeReference''::text AS step_key, id, "case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version" FROM "make_reference"';
END $$;
