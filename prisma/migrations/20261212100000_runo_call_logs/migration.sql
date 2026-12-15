-- One row per call that Runo CRM reports through the webhook (call event and, later, its recording link). callId is Runo's own id,
-- so a repeated delivery updates the same row instead of making a second one.
CREATE TABLE "call_logs" (
  "call_id"            TEXT PRIMARY KEY,
  "received_at"        TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "updated_at"         TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "caller_id"          TEXT NOT NULL DEFAULT '',     -- Runo user id of the agent
  "called_by"          TEXT NOT NULL DEFAULT '',     -- agent name
  "user_phone"         TEXT NOT NULL DEFAULT '',     -- agent phone (matches users.mobile_number)
  "customer_name"      TEXT NOT NULL DEFAULT '',
  "customer_id"        TEXT NOT NULL DEFAULT '',     -- Runo customer id
  "phone_number"       TEXT NOT NULL DEFAULT '',     -- customer phone as sent (+91...)
  "phone_digits"       TEXT NOT NULL DEFAULT '',     -- last 10 digits, used to match a lead / case
  "call_type"          TEXT NOT NULL DEFAULT '',     -- incoming | outgoing | missed
  "tag"                TEXT,                         -- unanswered | personal | null
  "start_time"         TIMESTAMPTZ(3),
  "duration_seconds"   INTEGER NOT NULL DEFAULT 0,
  "runo_created_at"    TIMESTAMPTZ(3),
  "process_id"         TEXT NOT NULL DEFAULT '',
  "recording_url"      TEXT NOT NULL DEFAULT '',     -- from the recording event
  "recording_at"       TIMESTAMPTZ(3),
  "lead_id"            TEXT,                         -- matched by phone, may be empty
  "case_id"            TEXT,
  CONSTRAINT "call_logs_type_chk" CHECK ("call_type" IN ('', 'incoming', 'outgoing', 'missed')),
  CONSTRAINT "call_logs_duration_chk" CHECK ("duration_seconds" >= 0)
);
CREATE INDEX "call_logs_phone_idx" ON "call_logs" ("phone_digits");
CREATE INDEX "call_logs_start_idx" ON "call_logs" ("start_time");
CREATE INDEX "call_logs_lead_idx" ON "call_logs" ("lead_id");
CREATE INDEX "call_logs_case_idx" ON "call_logs" ("case_id");
ALTER TABLE "call_logs" ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON "call_logs" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON "call_logs" TO urjacon_runtime;
