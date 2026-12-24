import { db } from "@/lib/pg";
import { getCase, saveCase } from "@/lib/store";
import { LOST_STAGE, STAGE_LABEL, newSchedule } from "@/lib/workflow";
import { NO_ASSIGNMENT, assigneeIds } from "@/lib/assign";

// Lost Deals (Issues & Problems > Reject Deal, owner: Ankita Ahuja): a deal that will not go ahead leaves the pipeline. The case sits at the
// stage `lostDeal`, with who / when / why and the page it was on kept in `row.lostDeal` (nothing is deleted). Only cases whose documents
// were received can be rejected (a case that is still at Document Receive for the first time has no deal yet).
export function rejectBlock(row) {
  if (!row) return "No case is linked to this issue";
  if (row.stage === LOST_STAGE) return "This deal is already rejected";
  if (row.stage === "done") return "A completed case cannot be rejected";
  if (!row.steps?.documentReceive) return "Reject Deal is only for cases whose documents were received";
  return "";
}

export async function rejectDeal(caseId, reason, user) {
  const row = await getCase(caseId);
  const block = rejectBlock(row);
  if (block) return { error: block };
  const now = new Date().toISOString();
  row.lostDeal = { at: now, by: user.name ?? "", reason, fromStage: row.stage, fromLabel: STAGE_LABEL[row.stage] ?? row.stage };
  row.stage = LOST_STAGE;
  if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
  if (row.revert?.open) row.revert = { ...row.revert, open: false, closedAt: now };
  if (row.issue?.open) row.issue = { ...row.issue, open: false, resolvedAt: now, resolvedBy: user.name ?? "" };
  await saveCase(row);
  // The case is gone from the pipeline, so its open rows in Issues & Problems close with the reason.
  const sql = db();
  const person = user.name ?? "";
  await sql`
    update issue_tracker set
      assigned_by = case when assigned_at is null then ${person} else assigned_by end,
      responsible_person = case when responsible_person = '' then ${person} else responsible_person end,
      assigned_at = coalesce(assigned_at, ${now}::timestamptz),
      resolved_at = ${now}::timestamptz, resolved_by = ${person},
      resolution_remark = ${`Deal rejected: ${reason}`}, updated_at = ${now}::timestamptz
    where case_id = ${caseId} and resolved_at is null`;
  return { ok: true, lostDeal: row.lostDeal };
}

// The case leaves Lost Deals in memory: back on the page it was rejected from, the rejection kept in `row.lostDealHistory`.
export function unreject(row, user, now) {
  const target = row.lostDeal.fromStage;
  row.lostDealHistory = [...(row.lostDealHistory ?? []), { ...row.lostDeal, restoredAt: now, restoredBy: user.name ?? "" }];
  delete row.lostDeal;
  row.stage = target;
}

// Undo of Reject Deal (restoreDeal): the case goes back to the page it was rejected from (`lostDeal.fromStage`), exactly where the pipeline left it:
// its data and earlier pages are untouched. The page's schedule is kept when it is still waiting there, else a new one starts now. The
// rejection stays in `row.lostDealHistory`. The issues that the rejection closed stay closed. Nothing is sent to the customer.
export async function restoreDeal(caseId, user, tat) {
  const row = await getCase(caseId);
  if (!row) return { error: "Case not found" };
  if (row.stage !== LOST_STAGE) return { error: "This case is not in Lost Deals" };
  const target = row.lostDeal?.fromStage;
  if (!target || target === LOST_STAGE || target === "done" || !STAGE_LABEL[target]) return { error: "The page this deal was rejected from is not known, so it cannot be restored" };
  const now = new Date().toISOString();
  const waiting = row.schedule?.[target];
  row.schedule = { ...(row.schedule ?? {}), [target]: waiting && !waiting.actualDate ? waiting : newSchedule(target, now, tat) };
  unreject(row, user, now);
  await saveCase(row);
  return { ok: true, stage: target, label: STAGE_LABEL[target] ?? target };
}

const like = (w) => `%${w.replace(/[\\%_]/g, "\\$&")}%`;
export async function listLostDeals({ q, page, pageSize }) {
  const sql = db();
  const words = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  const search = words.length
    ? words.map((w) => sql`and (customer_name ilike ${like(w)} or coalesce(bp_sc_number, '') ilike ${like(w)} or id ilike ${like(w)} or mobile ilike ${like(w)})`)
    : sql``;
  const [{ count }] = await sql`select count(*)::int as count from cases where stage = ${LOST_STAGE} ${search}`;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const rows = await sql`
    select id, customer_name, bp_sc_number, mobile, village, state, branch, dealer, extra -> 'lostDeal' lost
    from cases where stage = ${LOST_STAGE} ${search}
    order by extra -> 'lostDeal' ->> 'at' desc nulls last, id desc limit ${pageSize} offset ${(current - 1) * pageSize}`;
  return {
    rows: rows.map((r) => ({
      id: r.id, customerName: r.customer_name, bpScNumber: r.bp_sc_number ?? "", mobile: r.mobile ?? "", village: r.village ?? "",
      state: r.state ?? "", branch: r.branch ?? "", dealer: r.dealer ?? "",
      rejectedAt: r.lost?.at ?? null, rejectedBy: r.lost?.by ?? "", reason: r.lost?.reason ?? "", fromLabel: r.lost?.fromLabel ?? "",
    })),
    total: count, page: current, pages, pageSize,
  };
}

export async function lostDealCount() {
  const [{ count }] = await db()`select count(*)::int as count from cases where stage = ${LOST_STAGE}`;
  return count;
}

// ---- Inform Customer (manual only) ----
const digits = (v) => String(v ?? "").replace(/\D/g, "");
export function waNumber(mobile) {
  const d = digits(mobile);
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
  return /^[6-9]\d{9}$/.test(ten) ? `91${ten}` : "";
}

// The customer's mobile (the case, else the consumer data by BP SC Number) and a message to start from.
export async function informInfo(issue) {
  const sql = db();
  let mobile = "";
  if (issue.caseId) [{ mobile } = {}] = await sql`select mobile from cases where id = ${issue.caseId}`;
  if (!waNumber(mobile) && issue.bpScNumber) {
    const [c] = await sql`select mobile_number from suggestion_data where bp_sc_number = ${issue.bpScNumber}`;
    if (c?.mobile_number) mobile = c.mobile_number;
  }
  const message = `Dear ${issue.customerName || "Customer"}, regarding your solar installation (BP SC No. ${issue.bpScNumber || "-"}): we have noted the following issue - ${String(issue.issue ?? "").split("\n")[0].slice(0, 300)}. Our team is working on it and will update you soon. - Urjacon`;
  // A case issue is sent by the issue_inform template: only the one-line detail (variable {{3}}) is edited. An issue with no case
  // keeps the manual wa.me message.
  const detail = String(issue.issue ?? "").split("\n")[0].trim().slice(0, 300);
  return issue.caseId
    ? { mobile: mobile ?? "", whatsapp: waNumber(mobile), auto: true, message: detail }
    : { mobile: mobile ?? "", whatsapp: waNumber(mobile), auto: false, message };
}

export async function recordInform(issueId, { message, mobile }, user) {
  const entry = { at: new Date().toISOString(), by: user.name ?? "", message, mobile };
  const [row] = await db()`
    update issue_tracker set customer_informs = customer_informs || ${db().json([entry])}::jsonb, updated_at = now()
    where id = ${issueId} returning customer_informs`;
  return row ? row.customer_informs : null;
}

