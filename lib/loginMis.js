import { db, tx } from "@/lib/pg";

// Login PMSG > Upload MIS (table login_mis, one row per BP SC Number).
// Each upload is checked against what is already stored:
//   new       BP SC Number not stored yet -> inserted
//   changed   stored, but any column of the MIS row differs -> updated (updated_at moves)
//   same      stored with the same values -> not written
export const MIS_MAX_ROWS = 5000;

const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// Stored field -> table column. Every one of them is compared with the saved row on a later upload.
const FIELDS = [
  ["discomName", "discom_name", 200], ["subDivisionName", "sub_division_name", 200], ["consumerName", "customer_name", 200],
  ["mobileNo", "mobile_number", 40], ["proposedCapacity", "proposed_capacity", 40], ["status", "status", 100],
];

// One uploaded row (as read by lib/misFile.js) -> the stored shape, or null without a BP SC Number (Consumer Number).
export function cleanMis(input) {
  const bp = text(input?.bp, 40).replace(/\.0+$/, "");
  if (!bp) return null;
  const row = { bp };
  for (const [key, , max] of FIELDS) row[key] = text(input?.[key], max);
  return row;
}

const same = (old, row) => FIELDS.every(([key, column]) => old[column] === row[key]);

// rows: cleaned rows, one per BP SC (the last row of a file wins). Returns { results, counts }, results in the
// same order: { bp, state: "new" | "changed" | "same", previous: { discomName, subDivisionName, consumerName, mobileNo, proposedCapacity, status } | null }.
export async function saveMis(rows) {
  return tx(async (sql) => {
    const stored = rows.length
      ? await sql`select * from login_mis where bp_sc_number in ${sql(rows.map((r) => r.bp))}`
      : [];
    const byBp = new Map(stored.map((r) => [r.bp_sc_number, r]));
    const now = new Date();
    const fresh = [];
    const changed = [];
    const results = rows.map((r) => {
      const old = byBp.get(r.bp);
      if (!old) { fresh.push(r); return { bp: r.bp, state: "new", previous: null }; }
      const previous = { discomName: old.discom_name, subDivisionName: old.sub_division_name, consumerName: old.customer_name, mobileNo: old.mobile_number, proposedCapacity: old.proposed_capacity, status: old.status };
      if (same(old, r)) return { bp: r.bp, state: "same", previous };
      changed.push(r);
      return { bp: r.bp, state: "changed", previous };
    });
    const data = (list) => list.map((r) => ({ bp: r.bp, ...Object.fromEntries(FIELDS.map(([key, column]) => [column, r[key]])) }));
    const COLS = sql`as x(bp text, ${sql.unsafe(FIELDS.map(([, column]) => `${column} text`).join(", "))})`;
    const names = FIELDS.map(([, column]) => column);
    // A second upload of the same BP SC at the very same moment must not fail or double the row: the unique key keeps one.
    let inserted = fresh.length;
    if (fresh.length) {
      const done = await sql`
        insert into login_mis (bp_sc_number, ${sql.unsafe(names.join(", "))}, updated_at)
        select bp, ${sql.unsafe(names.map((n) => `x.${n}`).join(", "))}, ${now}
        from jsonb_to_recordset(${sql.json(data(fresh))}) ${COLS}
        on conflict (bp_sc_number) do nothing returning bp_sc_number`;
      inserted = done.length;
      const kept = new Set(done.map((r) => r.bp_sc_number));
      for (const r of results) if (r.state === "new" && !kept.has(r.bp)) r.state = "same";
    }
    if (changed.length) {
      await sql`
        update login_mis m set ${sql.unsafe(names.map((n) => `${n} = x.${n}`).join(", "))},
          updated_at = ${now}
        from jsonb_to_recordset(${sql.json(data(changed))}) ${COLS}
        where m.bp_sc_number = x.bp`;
    }
    return { results, counts: { new: inserted, changed: changed.length, same: rows.length - inserted - changed.length } };
  });
}

// Is a case (BP SC Number) in the portal, i.e. in the saved MIS, and at which portal step (the MIS Status)?
// { available: false } while no MIS has been uploaded at all, so "not in portal" is not claimed without data.
export async function portalLookup(bp) {
  const sql = db();
  const number = String(bp ?? "").replace(/\s+/g, "");
  const [{ n }] = await sql`select count(*)::int n from login_mis`;
  if (!n) return { available: false, found: false };
  if (!number) return { available: true, found: false };
  const [row] = await sql`select status, discom_name, sub_division_name, updated_at from login_mis where bp_sc_number = ${number}`;
  return row
    ? { available: true, found: true, status: row.status, discomName: row.discom_name, subDivisionName: row.sub_division_name, updatedAt: iso(row.updated_at) }
    : { available: true, found: false };
}

// Many BP SC Numbers at once (History tables): { available, map: { bp: { found, status } } }.
export async function portalLookupMany(bps) {
  const sql = db();
  const numbers = [...new Set((bps ?? []).map((b) => String(b ?? "").replace(/\s+/g, "")).filter(Boolean))].slice(0, 500);
  const [{ n }] = await sql`select count(*)::int n from login_mis`;
  if (!n) return { available: false, map: {} };
  const rows = numbers.length ? await sql`select bp_sc_number, status from login_mis where bp_sc_number = any(${numbers}::text[])` : [];
  const found = new Map(rows.map((r) => [r.bp_sc_number, r.status ?? ""]));
  return { available: true, map: Object.fromEntries(numbers.map((b) => [b, found.has(b) ? { found: true, status: found.get(b) } : { found: false }])) };
}

export async function countMis() {
  const [{ n }] = await db()`select count(*)::int n from login_mis`;
  return n;
}

const iso = (v) => (v ? new Date(v).toISOString() : null);

// Saved MIS rows, one page at a time (server side), with the case behind each BP SC Number.
//   group: "all" | "in" (a case exists here) | "out" (no case here); q: search over the MIS columns and the customer.
export async function listMis({ q, group, page, pageSize }) {
  const sql = db();
  const search = q ? `%${q.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null; // typed \ % _ match themselves
  const searchSql = search
    ? sql`lower(concat_ws(' ', m.bp_sc_number, m.customer_name, m.mobile_number, m.discom_name,
        m.sub_division_name, m.proposed_capacity, m.status, c.customer_name, c.id)) like ${search}`
    : sql`true`;
  const from = sql`from login_mis m left join cases c on c.bp_sc_number = m.bp_sc_number`;
  const [counts] = await sql`
    select count(*)::int "all", count(c.id)::int "in", (count(*) - count(c.id))::int "out" ${from} where ${searchSql}`;
  const groupSql = group === "in" ? sql`c.id is not null` : group === "out" ? sql`c.id is null` : sql`true`;
  const total = counts[group === "in" || group === "out" ? group : "all"];
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const cur = Math.min(Math.max(1, page), pages);
  const rows = await sql`
    select m.*, c.id case_id, c.customer_name case_customer, c.stage case_stage,
      exists (select 1 from case_visits s where s.case_id = c.id and s.step_key = 'login' and s.actual_date is not null) case_login_done
    ${from} where ${searchSql} and ${groupSql}
    order by m.id desc
    limit ${pageSize} offset ${(cur - 1) * pageSize}`;
  return {
    rows: rows.map((r) => ({
      id: r.id, bpScNumber: r.bp_sc_number, discomName: r.discom_name, subDivisionName: r.sub_division_name,
      consumerName: r.customer_name, mobileNo: r.mobile_number, proposedCapacity: r.proposed_capacity, status: r.status,
      lastUploadedAt: iso(r.updated_at),
      caseId: r.case_id, caseCustomer: r.case_customer, caseStage: r.case_stage, caseLoginDone: r.case_login_done,
    })),
    total, page: cur, pages, counts,
  };
}
