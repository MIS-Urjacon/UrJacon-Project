-- Every call Runo CRM makes to our webhook, stored as received (first step of the Runo integration: see what Runo really sends).
CREATE TABLE "runo_webhook_events" (
  "id"          SERIAL PRIMARY KEY,
  "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "verified"    BOOLEAN NOT NULL DEFAULT false,   -- the shared secret matched
  "event_id"    TEXT NOT NULL DEFAULT '',         -- Runo's own event id when the payload has one
  "headers"     JSONB NOT NULL DEFAULT '{}',      -- without cookie / authorization
  "payload"     JSONB NOT NULL DEFAULT '{}',
  "raw_body"    TEXT NOT NULL DEFAULT ''          -- kept when the body is not JSON
);
CREATE INDEX "runo_webhook_events_received_idx" ON "runo_webhook_events" ("received_at");
ALTER TABLE "runo_webhook_events" ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON "runo_webhook_events" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON "runo_webhook_events" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "runo_webhook_events_id_seq" TO urjacon_runtime;
