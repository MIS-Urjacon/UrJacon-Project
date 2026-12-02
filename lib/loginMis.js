import { db, tx } from "@/lib/pg";

// Login PMSG > Upload MIS (table login_mis, one row per BP SC Number).
// Each upload is checked against what is already stored:
//   new       BP SC Number not stored yet -> inserted
//   changed   stored, but any column of the MIS row differs -> updated (upload_count + 1)
//   same      stored with the same values -> not written
export const MIS_MAX_ROWS = 5000;

const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// Stored field -> table column. Every one of them is compared with the saved row on a later upload.
const FIELDS = [
  ["applicationNo", "application_no", 100], ["discomName", "discom_name", 200], ["circleName", "circle_name", 200],
  ["divisionName", "division_name", 200], ["subDivisionName", "sub_division_name", 200], ["consumerName", "consumer_name", 200],
  ["mobileNo", "mobile_no", 40], ["proposedCapacity", "proposed_capacity", 40], ["loginStatus", "login_status", 100],
  ["submittedOn", "submitted_on", 60], ["reverification", "reverification", 200], ["duplicateSrNo", "duplicate_sr_no", 100],
];

// One uploaded row (as read by lib/misFile.js) -> the stored shape, or null without a BP SC Number (Consumer Number).
export function cleanMis(input) {
  const bp = text(input?.bp, 40).replace(/\.0+$/, "");
  if (!bp) return null;
  const row = { bp, loggedIn: Boolean(input?.loggedIn) };
  for (const [key, , max] of FIELDS) row[key] = text(key === "loginStatus" ? input?.status : input?.[key], max);
  return row;
}

const same = (old, row) => old.logged_in === row.loggedIn && FIELDS.every(([key, column]) => old[column] === row[key]);

// rows: cleaned rows, one per BP SC (the last row of a file wins). Returns { results, counts }, results in the
// same order: { bp, state: "new" | "changed" | "same", previous: { loginStatus, loggedIn, applicationNo, submittedOn } | null }.
export async function saveMis(rows, { fileName, user }) {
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
      const previous = { loginStatus: old.login_status, loggedIn: old.logged_in, applicationNo: old.application_no, submittedOn: old.submitted_on };
      if (same(old, r)) return { bp: r.bp, state: "same", previous };
      changed.push(r);
      return { bp: r.bp, state: "changed", previous };
    });
    const data = (list) => list.map((r) => ({ bp: r.bp, logged_in: r.loggedIn, ...Object.fromEntries(FIELDS.map(([key, column]) => [column, r[key]])) }));
    const COLS = sql`as x(bp text, logged_in boolean, ${sql.unsafe(FIELDS.map(([, column]) => `${column} text`).join(", "))})`;
    const names = FIELDS.map(([, column]) => column);
    // A second upload of the same BP SC at the very same moment must not fail or double the row: the unique key keeps one.
    let inserted = fresh.length;
    if (fresh.length) {
      const done = await sql`
        insert into login_mis (bp_sc_number, logged_in, ${sql.unsafe(names.join(", "))}, file_name, uploaded_by, first_uploaded_at, last_uploaded_at)
        select bp, logged_in, ${sql.unsafe(names.map((n) => `x.${n}`).join(", "))}, ${fileName}, ${user?.name ?? ""}, ${now}, ${now}
        from jsonb_to_recordset(${sql.json(data(fresh))}) ${COLS}
        on conflict (bp_sc_number) do nothing returning bp_sc_number`;
      inserted = done.length;
      const kept = new Set(done.map((r) => r.bp_sc_number));
      for (const r of results) if (r.state === "new" && !kept.has(r.bp)) r.state = "same";
    }
    if (changed.length) {
      await sql`
        update login_mis m set logged_in = x.logged_in, ${sql.unsafe(names.map((n) => `${n} = x.${n}`).join(", "))},
          file_name = ${fileName}, uploaded_by = ${user?.name ?? ""},
          last_uploaded_at = ${now}, upload_count = m.upload_count + 1, updated_at = ${now}
        from jsonb_to_recordset(${sql.json(data(changed))}) ${COLS}
        where m.bp_sc_number = x.bp`;
    }
    return { results, counts: { new: inserted, changed: changed.length, same: rows.length - inserted - changed.length } };
  });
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
    ? sql`lower(concat_ws(' ', m.bp_sc_number, m.application_no, m.consumer_name, m.mobile_no, m.discom_name, m.circle_name, m.division_name,
        m.sub_division_name, m.login_status, m.submitted_on, c.customer_name, c.id)) like ${search}`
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
      exists (select 1 from case_steps s where s.case_id = c.id and s.step_key = 'login' and s.actual_date is not null) case_login_done
    ${from} where ${searchSql} and ${groupSql}
    order by m.first_uploaded_at desc, m.id
    limit ${pageSize} offset ${(cur - 1) * pageSize}`;
  return {
    rows: rows.map((r) => ({
      id: r.id, bpScNumber: r.bp_sc_number, applicationNo: r.application_no, discomName: r.discom_name, circleName: r.circle_name,
      divisionName: r.division_name, subDivisionName: r.sub_division_name, consumerName: r.consumer_name, mobileNo: r.mobile_no,
      proposedCapacity: r.proposed_capacity, status: r.login_status, loggedIn: r.logged_in, submittedOn: r.submitted_on,
      reverification: r.reverification, duplicateSrNo: r.duplicate_sr_no, fileName: r.file_name, uploadedBy: r.uploaded_by,
      lastUploadedAt: iso(r.last_uploaded_at), uploadCount: r.upload_count,
      caseId: r.case_id, caseCustomer: r.case_customer, caseStage: r.case_stage, caseLoginDone: r.case_login_done,
    })),
    total, page: cur, pages, counts,
  };
}
