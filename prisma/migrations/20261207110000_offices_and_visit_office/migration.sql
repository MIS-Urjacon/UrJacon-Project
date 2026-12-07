-- Office master (Settings > System Masters > Office): a short code and the office address. Call Tracker "Visit required" picks one
-- (dropdown of codes, the address is shown), and the choice is kept with that visit in call_tracker.
CREATE TABLE "offices" (
    "code" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "offices_pkey" PRIMARY KEY ("code"),
    CONSTRAINT "offices_code_chk" CHECK ("code" <> '')
);

ALTER TABLE "call_tracker" ADD COLUMN "office_code" TEXT NOT NULL DEFAULT '';
ALTER TABLE "call_tracker" ADD COLUMN "office_address" TEXT NOT NULL DEFAULT '';

-- RLS like every table: no policy for anon / authenticated; the server login urjacon_runtime gets its own.
ALTER TABLE public.offices ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE r text;
BEGIN
  FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.offices FROM %I', r);
  END LOOP;
END $$;
REVOKE ALL ON TABLE public.offices FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offices TO urjacon_runtime;
CREATE POLICY urjacon_runtime_access ON public.offices FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
