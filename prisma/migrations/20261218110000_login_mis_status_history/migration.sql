-- Status history of the saved MIS (Upload MIS). login_mis keeps ONE row per BP SC Number (the latest status, overwritten as before);
-- this table adds one row each time an upload CHANGES the Status of an already saved BP SC Number. A new BP SC Number, an upload with
-- the same status, or a change of another column writes nothing here. Insert-only: nothing is updated or deleted by the app.
CREATE TABLE "login_mis_history" (
  "id"            SERIAL PRIMARY KEY,
  "bp_sc_number"  TEXT NOT NULL,
  "old_status"    TEXT NOT NULL DEFAULT '',
  "new_status"    TEXT NOT NULL DEFAULT '',
  "changed_at"    TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "changed_by"    TEXT NOT NULL DEFAULT '',
  CONSTRAINT "login_mis_history_changed_chk" CHECK ("old_status" IS DISTINCT FROM "new_status")
);
CREATE INDEX "login_mis_history_bp_idx" ON "login_mis_history" ("bp_sc_number", "changed_at" DESC);
ALTER TABLE "login_mis_history" ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON "login_mis_history" FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON "login_mis_history" TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE "login_mis_history_id_seq" TO urjacon_runtime;
