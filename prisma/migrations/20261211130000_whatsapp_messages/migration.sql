-- Log of every WhatsApp template message the system sends (or would send): who, which template, result. Also stops duplicates.
CREATE TABLE "whatsapp_messages" (
  "id"             SERIAL PRIMARY KEY,
  "case_id"        TEXT NOT NULL REFERENCES "cases"("id") ON DELETE CASCADE,
  "event"          TEXT NOT NULL,                 -- key in lib/whatsapp/templates.js, e.g. doc_received
  "template"       TEXT NOT NULL,
  "dedupe_key"     TEXT NOT NULL DEFAULT 'once',  -- same case + event + key is sent only once
  "recipient_type" TEXT NOT NULL DEFAULT 'customer',
  "to_mobile"      TEXT NOT NULL DEFAULT '',
  "params"         JSONB NOT NULL DEFAULT '[]',
  "status"         TEXT NOT NULL,                 -- sent / failed / skipped / dry_run
  "reason"         TEXT NOT NULL DEFAULT '',      -- why skipped / the error
  "wa_message_id"  TEXT NOT NULL DEFAULT '',
  "created_at"     TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "sent_at"        TIMESTAMPTZ(3),
  CONSTRAINT "whatsapp_messages_status_chk" CHECK ("status" IN ('sent','failed','skipped','dry_run')),
  CONSTRAINT "whatsapp_messages_recipient_chk" CHECK ("recipient_type" IN ('customer','surveyor'))
);
CREATE UNIQUE INDEX "whatsapp_messages_dedupe_key" ON "whatsapp_messages" ("case_id","event","dedupe_key","recipient_type");
CREATE INDEX "whatsapp_messages_case_idx" ON "whatsapp_messages" ("case_id");
ALTER TABLE "whatsapp_messages" ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON "whatsapp_messages" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON "whatsapp_messages" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "whatsapp_messages_id_seq" TO urjacon_runtime;
