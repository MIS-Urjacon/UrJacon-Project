-- "Office only" login: a ticked user can use the system only from a saved office network (public IP).
-- Additive: every existing user stays unrestricted.
ALTER TABLE users ADD COLUMN office_only boolean NOT NULL DEFAULT false;

CREATE TABLE office_networks (
  id serial PRIMARY KEY,
  ip text NOT NULL,
  label text NOT NULL DEFAULT '',
  created_by text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CONSTRAINT office_networks_ip_key UNIQUE (ip),
  CONSTRAINT office_networks_ip_chk CHECK (ip <> '')
);
CREATE TRIGGER office_networks_audit AFTER INSERT OR UPDATE OR DELETE ON office_networks FOR EACH ROW EXECUTE FUNCTION audit_row();
ALTER TABLE office_networks ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON office_networks FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON office_networks TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE office_networks_id_seq TO urjacon_runtime;
