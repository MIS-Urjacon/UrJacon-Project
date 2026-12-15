-- 1) Lost Deals: a case whose deal was rejected (Issues & Problems > Reject Deal) sits at this stage, outside every pipeline path.
INSERT INTO steps (step_key, slug, label, group_name, sort_order, tat_days, can_hold)
VALUES ('lostDeal', 'lost-deals', 'Lost Deals', 'INFORMATION', 90, 0, false)
ON CONFLICT (step_key) DO NOTHING;

-- 2) Inform Customer: every manual message sent about an issue is kept on the issue ([{at, by, message, mobile}]).
ALTER TABLE issue_tracker ADD COLUMN IF NOT EXISTS customer_informs jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 3) Monitoring: one inverter reading per case per day (commissioned cases with Wi-Fi available).
CREATE TABLE inverter_readings (
  id serial PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  reading_date date NOT NULL,
  generation_kwh numeric(10,2),
  status text NOT NULL,
  remark text,
  recorded_by text,
  recorded_at timestamptz(3) NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT inverter_readings_case_day_key UNIQUE (case_id, reading_date),
  CONSTRAINT inverter_readings_status_chk CHECK (status = ANY (ARRAY['Normal'::text, 'Low generation'::text, 'Offline'::text, 'Fault'::text])),
  CONSTRAINT inverter_readings_kwh_chk CHECK (generation_kwh IS NULL OR generation_kwh >= 0),
  CONSTRAINT inverter_readings_version_chk CHECK (version >= 1)
);
CREATE INDEX inverter_readings_case_idx ON inverter_readings (case_id, reading_date DESC);
CREATE TRIGGER inverter_readings_version BEFORE UPDATE ON inverter_readings FOR EACH ROW EXECUTE FUNCTION bump_version();
ALTER TABLE inverter_readings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER inverter_readings_audit AFTER INSERT OR UPDATE OR DELETE ON inverter_readings FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON inverter_readings FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON inverter_readings TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE inverter_readings_id_seq TO urjacon_runtime;
