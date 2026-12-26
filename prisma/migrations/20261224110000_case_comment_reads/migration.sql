-- When a user last read the comments of a case: comments by others after this time are "new" (table dot and bell).
CREATE TABLE case_comment_reads (
  user_id text NOT NULL,
  case_id text NOT NULL REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  seen_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, case_id)
);
ALTER TABLE case_comment_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON case_comment_reads FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON case_comment_reads TO urjacon_runtime;
