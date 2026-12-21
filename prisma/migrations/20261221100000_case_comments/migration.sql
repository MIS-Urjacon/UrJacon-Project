-- Case comments: anyone who can see a case can write a comment on it (text + optional files). Shown in the case journey.
-- A comment is never hard deleted by the app: delete sets deleted_at / deleted_by (the journey hides it).
CREATE TABLE case_comments (
  id serial PRIMARY KEY,
  case_id text NOT NULL REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  body text NOT NULL,
  files jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by text NOT NULL,
  created_by_id text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  edited_at timestamptz(3),
  deleted_at timestamptz(3),
  deleted_by text,
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT case_comments_body_chk CHECK (length(btrim(body)) > 0 AND length(body) <= 2000),
  CONSTRAINT case_comments_version_chk CHECK (version >= 1)
);
CREATE INDEX case_comments_case_idx ON case_comments (case_id, created_at DESC);
CREATE TRIGGER case_comments_version BEFORE UPDATE ON case_comments FOR EACH ROW EXECUTE FUNCTION bump_version();
ALTER TABLE case_comments ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER case_comments_audit AFTER INSERT OR UPDATE OR DELETE ON case_comments FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE POLICY urjacon_runtime_access ON case_comments FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON case_comments TO urjacon_runtime;
GRANT USAGE, SELECT ON SEQUENCE case_comments_id_seq TO urjacon_runtime;
