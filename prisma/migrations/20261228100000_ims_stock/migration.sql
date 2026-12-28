-- IMS (stock of material). Stock of an item = its entries (opening, purchase, return) - other out - what the Dispatch page sent.
-- What was dispatched is NOT copied here: it is read from dispatch.material_list, so a reverted dispatch gives its stock back by itself.
CREATE TABLE stock_items (
  id serial PRIMARY KEY,
  name text NOT NULL,
  name_key text NOT NULL,
  category text NOT NULL DEFAULT 'Other',
  unit text NOT NULL,
  min_qty numeric(12,2) NOT NULL DEFAULT 0,
  start_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date), -- dispatches from this date are minused
  created_by text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT stock_items_name_key_key UNIQUE (name_key),
  CONSTRAINT stock_items_name_chk CHECK (name <> '' AND name_key <> ''),
  CONSTRAINT stock_items_unit_chk CHECK (unit = ANY (ARRAY['nos'::text, 'set'::text, 'm'::text, 'kg'::text])),
  CONSTRAINT stock_items_min_chk CHECK (min_qty >= 0)
);

CREATE TABLE stock_entries (
  id serial PRIMARY KEY,
  item_id integer NOT NULL REFERENCES stock_items(id) ON DELETE RESTRICT,
  kind text NOT NULL,
  qty numeric(12,2) NOT NULL,
  entry_date date NOT NULL,
  rate numeric(12,2),
  supplier text NOT NULL DEFAULT '',
  bill_no text NOT NULL DEFAULT '',
  remark text NOT NULL DEFAULT '',
  created_by text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  cancelled_at timestamptz(3),
  cancelled_by text,
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT stock_entries_kind_chk CHECK (kind = ANY (ARRAY['opening'::text, 'purchase'::text, 'return'::text, 'out'::text])),
  CONSTRAINT stock_entries_qty_chk CHECK (qty > 0),
  CONSTRAINT stock_entries_rate_chk CHECK (rate IS NULL OR rate >= 0)
);
CREATE INDEX stock_entries_item_idx ON stock_entries (item_id);
CREATE INDEX stock_entries_created_idx ON stock_entries (created_at DESC);

-- Which stock item a line of a dispatch's Material List is. case_id NULL = every dispatch with that name; item_id NULL = not a stock item.
CREATE TABLE stock_matches (
  id serial PRIMARY KEY,
  name_key text NOT NULL,
  case_id text REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  item_id integer REFERENCES stock_items(id) ON DELETE CASCADE,
  qty numeric(12,2), -- the quantity to minus when the line's own quantity cannot be used (one dispatch only)
  created_by text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT stock_matches_qty_chk CHECK (qty IS NULL OR (qty >= 0 AND case_id IS NOT NULL))
);
CREATE UNIQUE INDEX stock_matches_key ON stock_matches (name_key, coalesce(case_id, ''));

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['stock_items', 'stock_entries', 'stock_matches'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION bump_version()', t || '_version', t);
    EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION audit_row()', t || '_audit', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY urjacon_runtime_access ON %I FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true)', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO urjacon_runtime', t);
    EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %I TO urjacon_runtime', t || '_id_seq');
  END LOOP;
END $$;

-- One name for the same material (case, spaces and signs do not matter; a DC / AC cable without its per-case note).
CREATE FUNCTION stock_key(s text) RETURNS text LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN t ~ '^(dc|ac) cable($|[^[:alnum:]_])' THEN substring(t from '^(?:dc|ac) cable')
              ELSE btrim(regexp_replace(t, '[^[:alnum:].]+', ' ', 'g')) END
  FROM (SELECT btrim(regexp_replace(lower(coalesce(s, '')), '\s+', ' ', 'g')) AS t) x
$f$;
GRANT EXECUTE ON FUNCTION stock_key(text) TO urjacon_runtime;

-- The dispatch that counts for each case (its latest submitted one). Read only: nothing is ever written to the dispatch table.
CREATE VIEW stock_dispatches WITH (security_invoker = true) AS
  SELECT DISTINCT ON (case_id) id, version, case_id, coalesce(material_list, '') AS material_list, actual_date, submitted_by,
    coalesce(dispatch_date, (actual_date AT TIME ZONE 'Asia/Kolkata')::date) AS dispatched_on
  FROM dispatch WHERE actual_date IS NOT NULL AND closed_at IS NULL
  ORDER BY case_id, attempt DESC;

-- The Material List of each dispatch, read once and kept (a copy that stock_sync() keeps up to date; never typed by anyone).
CREATE TABLE stock_parsed (
  dispatch_id integer NOT NULL,
  dispatch_version integer NOT NULL,
  case_id text NOT NULL REFERENCES cases(id) ON UPDATE CASCADE ON DELETE CASCADE,
  name_key text NOT NULL,
  name text NOT NULL,
  written text NOT NULL,
  qty numeric,
  unit text NOT NULL,
  PRIMARY KEY (dispatch_id, name_key)
);
ALTER TABLE stock_parsed ENABLE ROW LEVEL SECURITY;
CREATE POLICY urjacon_runtime_access ON stock_parsed FOR ALL TO urjacon_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, DELETE ON stock_parsed TO urjacon_runtime;

-- Called by the IMS page before it reads: forgets dispatches that changed or were reverted, and reads only the new ones.
CREATE FUNCTION stock_sync() RETURNS void LANGUAGE sql AS $f$
  DELETE FROM stock_parsed p WHERE NOT EXISTS (SELECT 1 FROM stock_dispatches d WHERE d.id = p.dispatch_id AND d.version = p.dispatch_version);

  INSERT INTO stock_parsed (dispatch_id, dispatch_version, case_id, name_key, name, written, qty, unit)
  WITH fresh AS (
    SELECT d.id, d.version, d.case_id, d.material_list FROM stock_dispatches d
    WHERE d.material_list <> '' AND NOT EXISTS (SELECT 1 FROM stock_parsed p WHERE p.dispatch_id = d.id)
  ), raw AS (
    SELECT d.id, d.version, d.case_id, l.ord,
      btrim(CASE WHEN l.line LIKE '%—%' THEN regexp_replace(l.line, '—[^—]*$', '') ELSE l.line END, E' \t\r') AS name,
      btrim(CASE WHEN l.line LIKE '%—%' THEN substring(l.line from '[^—]*$') ELSE '' END, E' \t\r') AS amount
    FROM fresh d CROSS JOIN LATERAL string_to_table(d.material_list, E'\n') WITH ORDINALITY AS l(line, ord)
  ), parsed AS (
    SELECT r.*, stock_key(r.name) AS name_key, replace(m.q[1], ',', '')::numeric AS qty,
      CASE WHEN m.q IS NULL THEN '?' ELSE
        CASE lower(m.q[3]) WHEN '' THEN ''
          WHEN 'nos' THEN 'nos' WHEN 'no' THEN 'nos' WHEN 'pcs' THEN 'nos' WHEN 'pc' THEN 'nos' WHEN 'piece' THEN 'nos' WHEN 'pieces' THEN 'nos' WHEN 'unit' THEN 'nos' WHEN 'units' THEN 'nos'
          WHEN 'set' THEN 'set' WHEN 'sets' THEN 'set'
          WHEN 'm' THEN 'm' WHEN 'mtr' THEN 'm' WHEN 'mtrs' THEN 'm' WHEN 'meter' THEN 'm' WHEN 'meters' THEN 'm' WHEN 'metre' THEN 'm' WHEN 'metres' THEN 'm'
          WHEN 'kg' THEN 'kg' WHEN 'kgs' THEN 'kg' ELSE '?' END END AS unit
    FROM raw r
    LEFT JOIN LATERAL (SELECT regexp_match(r.amount, '^([0-9][0-9,]*(\.[0-9]+)?)\s*([a-zA-Z]*)\.?$') AS q) m ON true
  )
  -- The same material written twice in one list is added up.
  SELECT id, version, case_id, name_key, (array_agg(name ORDER BY ord))[1], string_agg(amount, ' + ' ORDER BY ord),
    CASE WHEN count(*) FILTER (WHERE unit = '?') = 0 AND min(unit) = max(unit) THEN sum(qty) END, min(unit)
  FROM parsed
  WHERE name_key <> '' AND NOT (name_key = 'new item' AND amount = '') AND name !~* '^surveyor''s note'
  GROUP BY id, version, case_id, name_key
  ON CONFLICT DO NOTHING;
$f$;
GRANT EXECUTE ON FUNCTION stock_sync() TO urjacon_runtime;

-- One row per material of a dispatch, with the stock item it is and how much it takes.
-- status: ok (minused) | ignored (not a stock item) | before (older than the item's start date) | match (which item?) | qty (how much?)
CREATE VIEW stock_lines WITH (security_invoker = true) AS
WITH matched AS (
  SELECT p.case_id, p.name_key, p.name, p.written, p.qty, p.unit, d.dispatched_on, d.actual_date, d.submitted_by,
    (own.id IS NOT NULL OR k.id IS NOT NULL OR g.id IS NOT NULL) AS found,
    CASE WHEN own.id IS NOT NULL THEN own.item_id WHEN k.id IS NOT NULL THEN k.id ELSE g.item_id END AS item_id,
    own.qty AS given_qty
  FROM stock_parsed p
  JOIN stock_dispatches d ON d.id = p.dispatch_id AND d.version = p.dispatch_version
  LEFT JOIN stock_matches own ON own.name_key = p.name_key AND own.case_id = p.case_id
  LEFT JOIN stock_items k ON k.name_key = p.name_key
  LEFT JOIN stock_matches g ON g.name_key = p.name_key AND g.case_id IS NULL
  WHERE d.dispatched_on >= (SELECT min(start_date) FROM stock_items)
), resolved AS (
  SELECT m.*, i.name AS item_name, i.unit AS item_unit,
    CASE WHEN NOT m.found THEN 'match'
         WHEN m.item_id IS NULL THEN 'ignored'
         WHEN m.dispatched_on < i.start_date THEN 'before'
         WHEN m.given_qty IS NOT NULL THEN 'ok'
         WHEN m.qty IS NULL OR (m.unit <> '' AND m.unit <> i.unit) THEN 'qty'
         ELSE 'ok' END AS status
  FROM matched m LEFT JOIN stock_items i ON i.id = m.item_id
)
SELECT case_id, name_key, name, written, dispatched_on, actual_date, submitted_by, status, item_id,
  coalesce(item_name, '') AS item_name, coalesce(item_unit, '') AS unit,
  CASE WHEN status = 'ok' THEN coalesce(given_qty, qty) END AS qty
FROM resolved;

GRANT SELECT ON stock_dispatches, stock_lines TO urjacon_runtime;

-- The items that are on every dispatch. Panels, inverters and structures are added on the page (their names differ).
INSERT INTO stock_items (name, name_key, category, unit, created_by) VALUES
  ('DC cable', 'dc cable', 'Cable', 'm', 'System'),
  ('AC cable', 'ac cable', 'Cable', 'm', 'System'),
  ('Earthing cable', 'earthing cable', 'Cable', 'm', 'System'),
  ('ACDB', 'acdb', 'Electrical', 'nos', 'System'),
  ('DCDB', 'dcdb', 'Electrical', 'nos', 'System'),
  ('Lightning arrester', 'lightning arrester', 'Electrical', 'nos', 'System'),
  ('Earthing kit', 'earthing kit', 'Electrical', 'set', 'System');
