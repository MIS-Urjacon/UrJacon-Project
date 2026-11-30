-- Issues & Problems tracker (PMSG Issues and Problems sheet): a customer problem is reported, assigned to a
-- responsible person (Step 1, 8 working hours) and resolved (Step 2, 40 working hours). The case does not move.
-- Separate from "issues" (Report Issue / Login Hold send-backs to Document Receive).

-- CreateTable
CREATE TABLE "issue_tracker" (
    "id" SERIAL NOT NULL,
    "source_key" TEXT,
    "reported_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reported_by" TEXT NOT NULL DEFAULT '',
    "bp_sc_number" TEXT NOT NULL,
    "case_id" TEXT,
    "customer_name" TEXT NOT NULL DEFAULT '',
    "issue" TEXT NOT NULL,
    "remarks" TEXT NOT NULL DEFAULT '',
    "files" JSONB NOT NULL DEFAULT '[]',
    "bank" TEXT NOT NULL DEFAULT '',
    "branch" TEXT NOT NULL DEFAULT '',
    "dealer" TEXT NOT NULL DEFAULT '',
    "responsible_person" TEXT NOT NULL DEFAULT '',
    "assign_planned_at" TIMESTAMPTZ(3),
    "assigned_at" TIMESTAMPTZ(3),
    "assigned_by" TEXT NOT NULL DEFAULT '',
    "working_remark" TEXT NOT NULL DEFAULT '',
    "resolve_planned_at" TIMESTAMPTZ(3),
    "resolved_at" TIMESTAMPTZ(3),
    "resolved_by" TEXT NOT NULL DEFAULT '',
    "resolution_remark" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_tracker_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "issue_tracker_source_key_key" ON "issue_tracker"("source_key");
CREATE INDEX "issue_tracker_bp_sc_number_idx" ON "issue_tracker"("bp_sc_number");
CREATE INDEX "issue_tracker_case_id_idx" ON "issue_tracker"("case_id");
CREATE INDEX "issue_tracker_open_idx" ON "issue_tracker"("resolved_at", "reported_at" DESC);

-- AddForeignKey (the link to a case is optional; the BP SC Number text is the key)
ALTER TABLE "issue_tracker" ADD CONSTRAINT "issue_tracker_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Rules: the report needs a BP SC Number and an issue; a resolution needs the assignment first; JSON files is a list.
ALTER TABLE "issue_tracker"
  ADD CONSTRAINT issue_tracker_required_chk CHECK (btrim(bp_sc_number) <> '' AND btrim(issue) <> ''),
  ADD CONSTRAINT issue_tracker_order_chk CHECK (resolved_at IS NULL OR assigned_at IS NOT NULL),
  ADD CONSTRAINT issue_tracker_files_chk CHECK (jsonb_typeof(files) = 'array'),
  ADD CONSTRAINT issue_tracker_version_chk CHECK (version >= 1);

-- Same triggers as every other table: optimistic-lock version and audit log.
CREATE TRIGGER issue_tracker_version BEFORE UPDATE ON public.issue_tracker FOR EACH ROW EXECUTE FUNCTION public.bump_version();
CREATE TRIGGER issue_tracker_audit AFTER INSERT OR UPDATE OR DELETE ON public.issue_tracker FOR EACH ROW EXECUTE FUNCTION public.audit_row();

-- RLS like every table: no policy for anon / authenticated; the server login urjacon_runtime gets its own.
ALTER TABLE public.issue_tracker ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.issue_tracker FROM %I', r);
    EXECUTE format('REVOKE ALL ON SEQUENCE public.issue_tracker_id_seq FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.issue_tracker FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.issue_tracker_id_seq FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.issue_tracker TO urjacon_runtime;
GRANT USAGE ON SEQUENCE public.issue_tracker_id_seq TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.issue_tracker FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
