-- next_record_id padded the number with lpad(n, 4, '0'). lpad CUTS a longer text, so number 10000 became 'L-1000'
-- (already used) and the function looped until "could not find a free lead number". Numbers of 5 digits or more are
-- now written as they are. Everything else in the function is unchanged. Safe to run again.
CREATE OR REPLACE FUNCTION public.next_record_id(kind text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  seq text; tbl text; pre text; n bigint; candidate text; top bigint; free boolean; tries int := 0;
BEGIN
  IF kind = 'lead' THEN seq := 'public.lead_number_seq'; tbl := 'leads'; pre := 'L';
  ELSIF kind = 'case' THEN seq := 'public.case_number_seq'; tbl := 'cases'; pre := 'C';
  ELSIF kind = 'user' THEN seq := 'public.user_number_seq'; tbl := 'users'; pre := 'U';
  ELSE RAISE EXCEPTION 'unknown record kind %', kind;
  END IF;
  LOOP
    n := nextval(seq::regclass);
    candidate := pre || '-' || CASE WHEN n >= 10000 THEN n::text ELSE lpad(n::text, 4, '0') END;
    EXECUTE format('SELECT NOT EXISTS (SELECT 1 FROM %I WHERE id = $1)', tbl) INTO free USING candidate;
    IF free THEN RETURN candidate; END IF;
    tries := tries + 1;
    IF tries = 3 THEN
      -- behind the table: move the sequence to the highest number in use (one session at a time)
      PERFORM pg_advisory_xact_lock(hashtext(seq));
      EXECUTE format('SELECT COALESCE(max(substring(id from 3)::bigint), 0) FROM %I WHERE id ~ $1', tbl)
        INTO top USING '^' || pre || '-[0-9]+$';
      PERFORM setval(seq::regclass, greatest(top, (SELECT COALESCE(last_value, 0) FROM pg_sequences WHERE schemaname = 'public' AND sequencename = split_part(seq, '.', 2))));
    END IF;
    IF tries > 50 THEN RAISE EXCEPTION 'could not find a free % number', kind; END IF;
  END LOOP;
END $function$;
