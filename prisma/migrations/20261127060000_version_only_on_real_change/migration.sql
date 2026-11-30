-- version (optimistic lock) goes up only when the row really changed. A save that changes nothing
-- (only the app's own updated_at stamp on cases) keeps the old version and updated_at, so the audit
-- trigger sees no change and writes no audit_log row.
CREATE OR REPLACE FUNCTION public.bump_version() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE ignore text[] := ARRAY['version'];
BEGIN
  IF TG_TABLE_NAME = 'cases' THEN ignore := ignore || 'updated_at'; END IF;
  IF (to_jsonb(NEW) - ignore) IS NOT DISTINCT FROM (to_jsonb(OLD) - ignore) THEN
    NEW.version := OLD.version;
    IF TG_TABLE_NAME = 'cases' THEN NEW.updated_at := OLD.updated_at; END IF;
  ELSE
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.bump_version() FROM PUBLIC;
