-- The exact quotation that went to the customer, frozen at the moment of sending. One row per send (first send, each revision,
-- each new quotation). The app login can only SELECT and INSERT here: a sent copy is never changed or deleted by the app,
-- so editing the lead or the quotation data later cannot change what was sent. (A lead's deletion removes its copies through
-- the foreign key, which runs with the table owner's rights.)
CREATE TABLE "quotation_sent" (
  "id"            SERIAL PRIMARY KEY,
  "lead_id"       TEXT NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "sent_at"       TIMESTAMPTZ(3) NOT NULL,
  "sent_by"       TEXT NOT NULL DEFAULT '',
  "reference"     TEXT NOT NULL DEFAULT '',
  "number"        TEXT NOT NULL DEFAULT '',          -- reference + /R1 ...
  "series"        INTEGER NOT NULL DEFAULT 1,
  "revision_no"   INTEGER NOT NULL DEFAULT 0,
  "customer_name" TEXT NOT NULL DEFAULT '',
  "mobile"        TEXT NOT NULL DEFAULT '',
  "kw_wanted"     NUMERIC(8,2) NOT NULL DEFAULT 0,
  "price"         NUMERIC(14,2) NOT NULL DEFAULT 0,
  "payment_mode"  TEXT NOT NULL DEFAULT '',
  "snapshot"      JSONB NOT NULL DEFAULT '{}',       -- every quotation field of the lead at that moment (incl. the proposal data)
  "html"          TEXT NOT NULL,                     -- the 11-page document exactly as it was sent
  "sha256"        TEXT NOT NULL,                     -- fingerprint of html
  "size_bytes"    INTEGER NOT NULL,
  "created_at"    TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  CONSTRAINT "quotation_sent_size_chk" CHECK ("size_bytes" > 0),
  CONSTRAINT "quotation_sent_lead_sent_key" UNIQUE ("lead_id", "sent_at")
);
CREATE INDEX "quotation_sent_lead_idx" ON "quotation_sent" ("lead_id");
ALTER TABLE "quotation_sent" ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON "quotation_sent" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON "quotation_sent" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "quotation_sent_id_seq" TO urjacon_runtime;

-- Nobody changes a sent copy (not even with a direct UPDATE).
CREATE FUNCTION public.quotation_sent_no_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'A sent quotation copy cannot be changed'; END $$;
CREATE TRIGGER quotation_sent_no_update BEFORE UPDATE ON "quotation_sent" FOR EACH ROW EXECUTE FUNCTION public.quotation_sent_no_update();
