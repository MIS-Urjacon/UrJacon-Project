-- Serial numbers are made by the database, so users saving at the same time always get different numbers.

-- 1) Lead / case / user ids (L-0001, C-1415, U-0032). nextval() is atomic: two callers never get the same number. A number
--    already used by an imported row is skipped; if the sequence is far behind the table (a bulk import) it is moved forward.
CREATE OR REPLACE FUNCTION public.next_record_id(kind text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    candidate := pre || '-' || lpad(n::text, 4, '0');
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
END $$;

-- 2) Quotation reference URJ/Q/26-27/0107: one counter row per financial year, updated atomically (the row lock makes
--    concurrent callers wait their turn). A new year starts from the highest reference already used, then counts up.
CREATE TABLE IF NOT EXISTS public.quotation_ref_counter (
  fy   text PRIMARY KEY,
  last integer NOT NULL CHECK (last >= 0)
);
ALTER TABLE public.quotation_ref_counter ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.next_quotation_ref(fy_text text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pre text := 'URJ/Q/' || fy_text || '/'; seed integer; n integer;
BEGIN
  SELECT COALESCE(max((regexp_match(substring(r FROM length(pre) + 1), '^[0-9]+'))[1]::integer), 0) INTO seed
    FROM (SELECT quotation_reference AS r FROM leads WHERE quotation_reference LIKE pre || '%'
          UNION SELECT reference FROM quotation WHERE reference LIKE pre || '%') used;
  INSERT INTO quotation_ref_counter (fy, last) VALUES (fy_text, seed + 1)
    ON CONFLICT (fy) DO UPDATE SET last = greatest(quotation_ref_counter.last, seed) + 1
    RETURNING last INTO n;
  RETURN pre || lpad(n::text, 4, '0');
END $$;

REVOKE ALL ON FUNCTION public.next_record_id(text), public.next_quotation_ref(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.next_record_id(text), public.next_quotation_ref(text) TO urjacon_runtime;
