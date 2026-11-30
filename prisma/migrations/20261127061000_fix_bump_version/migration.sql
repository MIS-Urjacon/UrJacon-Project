-- Fix of 20261127060000: the extra ignored key must be typed as text.
CREATE OR REPLACE FUNCTION public.bump_version() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE ignore text[] := ARRAY['version']::text[];
BEGIN
  IF TG_TABLE_NAME = 'cases' THEN ignore := array_append(ignore, 'updated_at'::text); END IF;
  IF (to_jsonb(NEW) - ignore) IS NOT DISTINCT FROM (to_jsonb(OLD) - ignore) THEN
    NEW.version := OLD.version;
    IF TG_TABLE_NAME = 'cases' THEN NEW.updated_at := OLD.updated_at; END IF;
  ELSE
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.bump_version() FROM PUBLIC;
