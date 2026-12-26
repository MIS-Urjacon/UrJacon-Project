import { db, tx } from "@/lib/pg";
import { sqlReadCases, sqlSaveCase } from "@/lib/sql";
import { newSchedule, nextStage } from "@/lib/workflow";
import { readTatConfig } from "@/lib/tatConfig";
import { vendorStatus } from "@/lib/misFile";

// Login PMSG > Upload MIS (table login_mis, one row per BP SC Number).
// Each upload is checked against what is already stored:
//   new       BP SC Number not stored yet -> inserted
//   changed   stored, but any column of the MIS row differs -> updated (updated_at moves)
//   same      stored with the same values -> not written
export const MIS_MAX_ROWS = 5000;

const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// Stored field -> table column. Every one of them is compared with the saved row on a later upload.
const FIELDS = [
  { key: "discomName", column: "discom_name", max: 200 },
  { key: "subDivisionName", column: "sub_division_name", max: 200 },
  { key: "consumerName", column: "customer_name", max: 200 },
  { key: "mobileNo", column: "mobile_number", max: 40 },
  { key: "proposedCapacity", column: "proposed_capacity", max: 40 },
  { key: "status", column: "status", max: 100 },
  { key: "portalApprovalDate", column: "portal_approval_date", type: "date" },
  { key: "subsidyRedeemDate", column: "subsidy_redeem_date", type: "date" },
  { key: "subsidyReference", column: "subsidy_reference", max: 200, type: "optionalText" },
  { key: "centralDisbursalDate", column: "central_disbursal_date", type: "date" },
  { key: "stateDisbursalDate", column: "state_disbursal_date", type: "date" },
];

const cleanDate = (value) => {
  const raw = text(value, 20);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw) && !isNaN(Date.parse(raw))) return raw;
  const isoDateTime = raw.match(/^(\d{4}-\d{2}-\d{2})[ T]/);
  if (isoDateTime) return isoDateTime[1];
  const match = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  const named = raw.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  const month = named ? ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(named[2].toLowerCase()) + 1 : 0;
  if (!match && !month) return "";
  const date = match
    ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`
    : `${named[3]}-${String(month).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  return isNaN(Date.parse(date)) ? "" : date;
};

// One uploaded row (as read by lib/misFile.js) -> the stored shape, or null without a BP SC Number (Consumer Number).
export function cleanMis(input) {
  const bp = text(input?.bp, 40).replace(/^'/, "").replace(/\.0+$/, "");
  if (!bp) return null;
  const row = { bp };
  for (const field of FIELDS) {
    // A date / reference column that the file does not have is null here: keepSaved() fills in the saved value.
    if (field.type && input?.[field.key] == null) row[field.key] = null;
    else row[field.key] = field.type === "date" ? cleanDate(input?.[field.key]) : text(input?.[field.key], field.max);
  }
  if (/^\d+\.\d+$/.test(row.proposedCapacity)) row.proposedCapacity = row.proposedCapacity.replace(/\.?0+$/, "");
  // The portal's CSV gives only the stage ("Subsidy Request"). The browser completes it; a tab still running older code
  // does not, so it is completed here too and a Status is never saved without its "(...)" part.
  const full = vendorStatus(row.status, { redeemed: row.subsidyRedeemDate, disbursed: row.centralDisbursalDate || row.stateDisbursalDate });
  row.statusFromStage = input?.statusFromStage === true || full !== row.status;
  row.status = full;
  return row;
}

export const REQUIRED_MIS_FIELDS = [
  ["bp", "bp_sc_number"],
  ["discomName", "discom_name"],
  ["subDivisionName", "sub_division_name"],
  ["consumerName", "customer_name"],
  ["mobileNo", "mobile_number"],
  ["proposedCapacity", "proposed_capacity"],
  ["status", "status"],
];
export const missingRequiredMisFields = (row) => REQUIRED_MIS_FIELDS.filter(([key]) => !row?.[key]).map(([, label]) => label);

// A date column is read from the database as a Date (UTC midnight): String() of it would give "Fri Oct 09".
const storedValue = (value) => value == null ? "" : (value instanceof Date ? value.toISOString() : String(value)).slice(0, 10);
const same = (old, row) => FIELDS.every(({ key, column, type }) =>
  (type === "date" ? storedValue(old[column]) : String(old[column] ?? "")) === row[key]);

const statusKey = (value) => String(value ?? "").toLowerCase().replace(/[^a-z]/g, "");
export const misProgress = (status, values = {}) => {
  const key = statusKey(status);
  const redeemedByDate = Boolean(storedValue(values.subsidy_redeem_date ?? values.subsidyRedeemDate));
  const disbursedByDate = Boolean(storedValue(
    values.central_disbursal_date ?? values.centralDisbursalDate ?? values.state_disbursal_date ?? values.stateDisbursalDate,
  ));
  return {
    portalApproved: redeemedByDate || disbursedByDate || key.startsWith("subsidyrequest") || key.startsWith("subsidydisbursal"),
    subsidyRedeemed: redeemedByDate || disbursedByDate || key === "subsidyrequestredeemed" || key.startsWith("subsidydisbursal"),
    subsidyDisbursed: disbursedByDate || key === "subsidydisbursaldisbursed",
  };
};

// What an uploaded row must not wipe from the saved one (the portal's two downloads do not have the same columns):
//   - a date / reference column missing from the file keeps its saved value, as long as the new Status still fits it;
//   - a masked mobile (******4134) never replaces a full number;
//   - "Subsidy Request (Return)" stays when the file only says "Subsidy Request" and the redeem date did not change.
function keepSaved(row, old) {
  const out = { ...row };
  const key = statusKey(row.status);
  const fits = {
    portalApprovalDate: key.startsWith("subsidy"),
    subsidyRedeemDate: key.startsWith("subsidy") && key !== "subsidyrequestnotredeemed",
    subsidyReference: key.startsWith("subsidy") && key !== "subsidyrequestnotredeemed",
    centralDisbursalDate: key === "subsidydisbursaldisbursed",
    stateDisbursalDate: key === "subsidydisbursaldisbursed",
  };
  for (const { key: name, column, type } of FIELDS) {
    if (out[name] !== null) continue;
    const saved = type === "date" ? storedValue(old?.[column]) : String(old?.[column] ?? "");
    out[name] = fits[name] ? saved : "";
  }
  if (old?.mobile_number && out.mobileNo.includes("*")) out.mobileNo = old.mobile_number;
  if (row.statusFromStage && key === "subsidyrequestredeemed" && statusKey(old?.status) === "subsidyrequestreturn"
    && storedValue(old.subsidy_redeem_date) === out.subsidyRedeemDate) out.status = old.status;
  return out;
}

const paymentMode = (row) => row.steps?.paymentWorkStart?.cashOrLoan ?? "";

function completeFromMis(row, step, data, now, tat) {
  row.steps = {
    ...row.steps,
    [step]: {
      ...data,
      workStatus: "Done",
      remark: "Automatically updated from uploaded portal MIS.",
      status: "done",
      submittedAt: now,
      submittedBy: "MIS Auto Update",
    },
  };
  row.schedule = {
    ...row.schedule,
    [step]: { ...(row.schedule?.[step] ?? newSchedule(step, now, tat)), actualDate: now },
  };
  const next = nextStage(step, row);
  row.stage = next;
  if (next !== "done") row.schedule[next] ??= newSchedule(next, now, tat);
  return next;
}

async function syncMisCases(sql, rows, now, tat) {
  if (!rows.length) return { portalApproval: 0, subsidyRedeem: 0, subsidyDisbursal: 0, cases: 0 };
  const saved = await sql`
    select bp_sc_number, status, status_changed_at, updated_at, portal_approval_date,
      subsidy_redeem_date, subsidy_reference, central_disbursal_date, state_disbursal_date
    from login_mis where bp_sc_number in ${sql(rows.map((row) => row.bp))}`;
  const byBp = new Map(saved.map((row) => [row.bp_sc_number, row]));
  const matches = await sql`
    select id, bp_sc_number from cases where bp_sc_number in ${sql([...byBp.keys()])} for update`;
  const cases = await sqlReadCases(matches.map((row) => row.id), sql);
  const counts = { portalApproval: 0, subsidyRedeem: 0, subsidyDisbursal: 0, cases: 0 };
  for (const row of cases) {
    const mis = byBp.get(row.bpScNumber);
    if (!mis) continue;
    const progress = misProgress(mis.status, mis);
    let touched = false;
    // One MIS row can move a cheque case through approval, redeem and disbursal in one transaction.
    for (let pass = 0; pass < 3; pass++) {
      if (row.stage === "portalInspectionApproval" && progress.portalApproved) {
        completeFromMis(row, "portalInspectionApproval", {
          portalStatus: "Approved",
          portalApprovalDate: storedValue(mis.portal_approval_date),
          misStatus: mis.status,
        }, now, tat);
        counts.portalApproval++;
        touched = true;
        continue;
      }
      const cashBlocked = paymentMode(row) === "Cash" && row.steps?.balanceClearance?.status !== "done";
      if (row.stage === "subsidyRedeem" && progress.subsidyRedeemed && !cashBlocked) {
        completeFromMis(row, "subsidyRedeem", {
          redeemDate: storedValue(mis.subsidy_redeem_date),
          subsidyReference: mis.subsidy_reference || "",
          misStatus: mis.status,
        }, now, tat);
        counts.subsidyRedeem++;
        touched = true;
        continue;
      }
      if (row.stage === "subsidyDisbursal" && progress.subsidyDisbursed) {
        completeFromMis(row, "subsidyDisbursal", {
          centralDisbursalDate: storedValue(mis.central_disbursal_date),
          stateDisbursalDate: storedValue(mis.state_disbursal_date),
          misStatus: mis.status,
        }, now, tat);
        counts.subsidyDisbursal++;
        touched = true;
        continue;
      }
      break;
    }
    if (touched) {
      await sqlSaveCase(row, sql);
      counts.cases++;
    }
  }
  return counts;
}

// rows: cleaned rows, one per BP SC (the last row of a file wins). Returns { results, counts }, results in the
// same order: { bp, state: "new" | "changed" | "same", previous: { discomName, subDivisionName, consumerName, mobileNo, proposedCapacity, status } | null }.
export async function saveMis(uploaded, { by = "" } = {}) {
  const tat = await readTatConfig();
  return tx(async (sql) => {
    const stored = uploaded.length
      ? await sql`select * from login_mis where bp_sc_number in ${sql(uploaded.map((r) => r.bp))}`
      : [];
    const byBp = new Map(stored.map((r) => [r.bp_sc_number, r]));
    const rows = uploaded.map((r) => keepSaved(r, byBp.get(r.bp)));
    const now = new Date();
    const fresh = [];
    const changed = [];
    const results = rows.map((r) => {
      const old = byBp.get(r.bp);
      if (!old) { fresh.push(r); return { bp: r.bp, state: "new", previous: null }; }
      const previous = Object.fromEntries(FIELDS.map(({ key, column, type }) => [key, type === "date" ? storedValue(old[column]) : old[column]]));
      if (same(old, r)) return { bp: r.bp, state: "same", previous };
      changed.push(r);
      return { bp: r.bp, state: "changed", previous };
    });
    const data = (list) => list.map((r) => ({ bp: r.bp, ...Object.fromEntries(FIELDS.map(({ key, column }) => [column, r[key]])) }));
    const COLS = sql`as x(bp text, ${sql.unsafe(FIELDS.map(({ column }) => `${column} text`).join(", "))})`;
    const names = FIELDS.map(({ column }) => column);
    const value = ({ column, type }) => type === "date"
      ? `nullif(x.${column}, '')::date`
      : type === "optionalText" ? `nullif(x.${column}, '')` : `x.${column}`;
    // A second upload of the same BP SC at the very same moment must not fail or double the row: the unique key keeps one.
    let inserted = fresh.length;
    if (fresh.length) {
      const done = await sql`
        insert into login_mis (bp_sc_number, ${sql.unsafe(names.join(", "))}, status_changed_at, updated_at)
        select bp, ${sql.unsafe(FIELDS.map(value).join(", "))}, ${now}, ${now}
        from jsonb_to_recordset(${sql.json(data(fresh))}) ${COLS}
        on conflict (bp_sc_number) do nothing returning bp_sc_number`;
      inserted = done.length;
      const kept = new Set(done.map((r) => r.bp_sc_number));
      for (const r of results) if (r.state === "new" && !kept.has(r.bp)) r.state = "same";
    }
    if (changed.length) {
      // History: only a change of the Status writes a row (a change of any other column does not).
      const statusChanges = changed.filter((r) => (byBp.get(r.bp)?.status ?? "") !== (r.status ?? ""));
      if (statusChanges.length) {
        await sql`
          insert into login_mis_history (bp_sc_number, old_status, new_status, changed_at, changed_by)
          select x.bp, x.old_status, x.new_status, ${now}, ${by}
          from jsonb_to_recordset(${sql.json(statusChanges.map((r) => ({ bp: r.bp, old_status: byBp.get(r.bp)?.status ?? "", new_status: r.status ?? "" })))})
            as x(bp text, old_status text, new_status text)`;
        const flagged = new Set(statusChanges.map((r) => r.bp));
        for (const result of results) if (flagged.has(result.bp)) result.statusChanged = true;
      }
      await sql`
        update login_mis m set ${sql.unsafe(FIELDS.map((field) => `${field.column} = ${value(field)}`).join(", "))},
          status_changed_at = case when m.status is distinct from x.status then ${now} else m.status_changed_at end,
          updated_at = ${now}
        from jsonb_to_recordset(${sql.json(data(changed))}) ${COLS}
        where m.bp_sc_number = x.bp`;
    }
    const autoUpdated = await syncMisCases(sql, rows, now.toISOString(), tat);
    return { results, counts: { new: inserted, changed: changed.length, same: rows.length - inserted - changed.length, statusChanged: results.filter((r) => r.statusChanged).length }, autoUpdated };
  });
}

// Status history of one BP SC Number, newest first: [{ id, oldStatus, newStatus, changedAt, changedBy }].
export async function listMisHistory(bp) {
  const number = String(bp ?? "").replace(/\s+/g, "");
  if (!number) return [];
  const rows = await db()`select id, old_status, new_status, changed_at, changed_by from login_mis_history
    where bp_sc_number = ${number} order by changed_at desc, id desc limit 100`;
  return rows.map((r) => ({ id: r.id, oldStatus: r.old_status, newStatus: r.new_status, changedAt: iso(r.changed_at), changedBy: r.changed_by }));
}

// Is a case (BP SC Number) in the portal, i.e. in the saved MIS, and at which portal step (the MIS Status)?
// { available: false } while no MIS has been uploaded at all, so "not in portal" is not claimed without data.
export async function portalLookup(bp) {
  const sql = db();
  const number = String(bp ?? "").replace(/\s+/g, "");
  const [{ n }] = await sql`select count(*)::int n from login_mis`;
  if (!n) return { available: false, found: false };
  if (!number) return { available: true, found: false };
  const [row] = await sql`
    select status, discom_name, sub_division_name, status_changed_at, updated_at,
      portal_approval_date, subsidy_redeem_date, subsidy_reference,
      central_disbursal_date, state_disbursal_date
    from login_mis where bp_sc_number = ${number}`;
  return row
    ? {
        available: true, found: true, status: row.status, discomName: row.discom_name,
        subDivisionName: row.sub_division_name, statusChangedAt: iso(row.status_changed_at),
        portalApprovalDate: storedValue(row.portal_approval_date), subsidyRedeemDate: storedValue(row.subsidy_redeem_date),
        subsidyReference: row.subsidy_reference, centralDisbursalDate: storedValue(row.central_disbursal_date),
        stateDisbursalDate: storedValue(row.state_disbursal_date), updatedAt: iso(row.updated_at),
      }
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
        m.sub_division_name, m.proposed_capacity, m.status, m.subsidy_reference, c.customer_name, c.id)) like ${search}`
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
      statusChangedAt: iso(r.status_changed_at), portalApprovalDate: storedValue(r.portal_approval_date),
      subsidyRedeemDate: storedValue(r.subsidy_redeem_date), subsidyReference: r.subsidy_reference,
      centralDisbursalDate: storedValue(r.central_disbursal_date), stateDisbursalDate: storedValue(r.state_disbursal_date),
      lastUploadedAt: iso(r.updated_at),
      caseId: r.case_id, caseCustomer: r.case_customer, caseStage: r.case_stage, caseLoginDone: r.case_login_done,
    })),
    total, page: cur, pages, counts,
  };
}
