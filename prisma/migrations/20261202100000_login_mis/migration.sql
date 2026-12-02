-- Login PMSG > Upload MIS: every uploaded MIS row is kept here (one row per BP SC Number). A later upload is checked
-- against these rows: new BP SC = inserted, same values = left alone, changed values = updated (upload_count + 1).

-- CreateTable
CREATE TABLE "login_mis" (
    "id" SERIAL NOT NULL,
    "bp_sc_number" TEXT NOT NULL,
    "login_status" TEXT NOT NULL DEFAULT '',
    "logged_in" BOOLEAN NOT NULL DEFAULT false,
    "application_no" TEXT NOT NULL DEFAULT '',
    "login_date" TEXT NOT NULL DEFAULT '',
    "remark" TEXT NOT NULL DEFAULT '',
    "file_name" TEXT NOT NULL DEFAULT '',
    "uploaded_by" TEXT NOT NULL DEFAULT '',
    "first_uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "upload_count" INTEGER NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_mis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "login_mis_bp_sc_number_key" ON "login_mis"("bp_sc_number");

ALTER TABLE "login_mis"
  ADD CONSTRAINT login_mis_required_chk CHECK (btrim(bp_sc_number) <> ''),
  ADD CONSTRAINT login_mis_count_chk CHECK (upload_count >= 1),
  ADD CONSTRAINT login_mis_version_chk CHECK (version >= 1);

-- Same triggers as every other table: optimistic-lock version and audit log.
CREATE TRIGGER login_mis_version BEFORE UPDATE ON public.login_mis FOR EACH ROW EXECUTE FUNCTION public.bump_version();
CREATE TRIGGER login_mis_audit AFTER INSERT OR UPDATE OR DELETE ON public.login_mis FOR EACH ROW EXECUTE FUNCTION public.audit_row();

-- RLS like every table: no policy for anon / authenticated; the server login urjacon_runtime gets its own.
ALTER TABLE public.login_mis ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.login_mis FROM %I', r);
    EXECUTE format('REVOKE ALL ON SEQUENCE public.login_mis_id_seq FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.login_mis FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.login_mis_id_seq FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.login_mis TO urjacon_runtime;
GRANT USAGE ON SEQUENCE public.login_mis_id_seq TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.login_mis FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
