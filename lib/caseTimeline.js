import { db } from "@/lib/pg";
import { canSee } from "@/lib/assign";
import { sqlReadCases } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";
import { STAGE_LABEL } from "@/lib/workflow";
import { listComments } from "@/lib/caseComments";

// Case page + journey timeline (sidebar > Information > Case Timeline). Read-only: everything is read from tables the
// system already keeps (page visits, assignments, issues, WhatsApp log, calls, lead follow-ups, quotations); nothing is stored.
// Each event: { at (ISO), kind, title, detail, by, tone } ; the list is newest first.
const stepName = (key) => STAGE_LABEL[key] ?? key;
const iso = (d) => (d ? new Date(d).toISOString() : null);
const like = (word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

// Search for the case list of the page. Same visibility as everywhere (`canSee`); admin / PC / management see all.
export async function searchCases(user, defaults, q, full) {
  const sql = db();
  const words = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  // No words = the latest cases (an empty list of conditions is not valid SQL, so it becomes "and true").
  const search = words.length
    ? words.map((w) => sql`and (customer_name ilike ${like(w)} or coalesce(bp_sc_number, '') ilike ${like(w)}
        or coalesce(mobile, '') ilike ${like(w)} or id ilike ${like(w)})`)
    : [sql`and true`];
  const ids = await sql`select id from cases where true ${search} order by timestamp desc, id desc limit ${full ? 25 : 200}`;
  const cases = ids.length ? (await sqlReadCases(ids.map((r) => r.id))).map(normalizeCase) : [];
  const order = new Map(ids.map((r, i) => [r.id, i]));
  return cases.filter((row) => canSee(user, row, defaults)).sort((a, b) => order.get(a.id) - order.get(b.id)).slice(0, 25).map((row) => ({
    id: row.id, customerName: row.customerName, bpScNumber: row.bpScNumber ?? "", mobile: row.mobile ?? "", village: row.village ?? "",
    state: row.state ?? "", stage: row.stage, stageLabel: STAGE_LABEL[row.stage] ?? row.stage,
  }));
}

export async function caseTimeline(user, defaults, caseId) {
  const sql = db();
  const [found] = await sqlReadCases([caseId]);
  if (!found) return { status: 404, error: "Case not found" };
  const row = normalizeCase(found);
  if (!canSee(user, row, defaults)) return { status: 403, error: "This case is not assigned to you" };

  const [visits, assigns, issues, messages, calls, leads, comments] = await Promise.all([
    sql`select step_key, attempt, timestamp, actual_date, closed_at, hold_code, hold_reason, work_status, remark, submitted_by
        from case_visits where case_id = ${caseId} order by timestamp, attempt`,
    sql`select page_label, action, kind, assigned_to_name, assigned_by_name, assigned_at, active from assign_work where case_id = ${caseId} order by assigned_at`,
    sql`select id, reported_at, reported_by, issue, issue_type, remarks, responsible_person, assigned_at, assigned_by, resolved_at, resolved_by,
        resolution_remark, revert_from_step, revert_to_step from issue_tracker where case_id = ${caseId} order by reported_at`,
    sql`select event, status, reason, created_at, sent_at from whatsapp_messages where case_id = ${caseId} order by created_at`,
    sql`select call_type, tag, start_time, duration_seconds, called_by, received_at from call_logs where case_id = ${caseId} order by coalesce(start_time, received_at)`,
    sql`select id, timestamp, created_by, source from leads where converted_case_id = ${caseId} or id = ${row.leadId ?? ""} limit 1`,
    listComments(caseId),
  ]);
  const lead = leads[0];
  const [followUps, quotes] = lead
    ? await Promise.all([
        sql`select timestamp, actual_date, contact_type, response, next_follow_up, visit_by, remark, by_user from call_tracker where lead_id = ${lead.id} order by timestamp`,
        sql`select sent_at, sent_by, reference, revision_no, kw_wanted, price, pdf_url from quotation_sent where lead_id = ${lead.id} order by sent_at`,
      ])
    : [[], []];

  const events = [];
  const push = (at, kind, title, extra = {}) => { if (at) events.push({ at: iso(at), kind, title, detail: "", by: "", tone: "slate", ...extra }); };

  if (lead) push(lead.timestamp, "lead", "Lead created", { by: lead.created_by ?? "", detail: lead.source ? `Source: ${lead.source}` : "", tone: "blue" });
  for (const f of followUps) {
    push(f.actual_date ?? f.timestamp, "lead", `Lead follow-up: ${f.response || f.contact_type || "entry"}`, {
      by: f.by_user ?? "", tone: "blue",
      detail: [f.contact_type, f.visit_by ? `Visit by ${f.visit_by}` : "", f.remark].filter(Boolean).join(" · "),
    });
  }
  for (const qt of quotes) {
    push(qt.sent_at, "quotation", `Quotation sent${qt.revision_no ? ` (R${qt.revision_no})` : ""}`, {
      by: qt.sent_by ?? "", tone: "blue", url: qt.pdf_url ?? "",
      detail: [qt.reference, qt.kw_wanted ? `${Number(qt.kw_wanted)} kW` : "", qt.price ? `₹${Number(qt.price).toLocaleString("en-IN")}` : ""].filter(Boolean).join(" · "),
    });
  }
  push(row.timestamp, "case", "Case created", { detail: row.id, tone: "green" });

  const now = Date.now();
  const steps = [];
  // A visit that was never finished, on a page the case is not waiting at (migrated cases carry such placeholder rows, all with
  // the same time), is not part of the journey: only the page the case is at, and the pages that run beside it, can be "waiting".
  const waitingHere = (key) => key === row.stage || ["siteSurvey", "makeReference", "tariffCheck"].includes(key);
  for (const v of visits) {
    if (!v.actual_date && !v.closed_at && !v.hold_reason && !v.hold_code && !waitingHere(v.step_key)) continue;
    const done = v.actual_date ? new Date(v.actual_date) : null;
    const start = new Date(v.timestamp);
    const state = done ? "done" : v.closed_at ? "sent back" : v.hold_reason || v.hold_code ? "hold" : "pending";
    const end = done ?? (v.closed_at ? new Date(v.closed_at) : null);
    const took = end ? end - start : now - start;
    const title = state === "done" ? `${stepName(v.step_key)} done`
      : state === "sent back" ? `${stepName(v.step_key)}: sent back`
      : state === "hold" ? `${stepName(v.step_key)}: on hold`
      : `${stepName(v.step_key)}: waiting here`;
    steps.push({ step: v.step_key, label: stepName(v.step_key), state, attempt: v.attempt, arrivedAt: iso(start), finishedAt: iso(end), ms: Math.max(took, 0), by: v.submitted_by ?? "" });
    push(end ?? start, "step", title, {
      by: v.submitted_by ?? "", step: v.step_key, state, attempt: v.attempt, arrivedAt: iso(start), ms: Math.max(took, 0),
      tone: state === "done" ? "green" : state === "pending" ? "amber" : "red",
      detail: [v.hold_code ? `${v.hold_code}` : "", v.hold_reason ?? "", v.remark ?? ""].filter(Boolean).join(" · "),
    });
  }
  for (const a of assigns) {
    push(a.assigned_at, "assign", `Assigned to ${a.assigned_to_name || "—"}`, {
      by: a.assigned_by_name ?? "", detail: [a.page_label, a.kind === "temporary" ? "Temporary" : a.kind === "permanent" ? "Permanent" : ""].filter(Boolean).join(" · "),
    });
  }
  for (const i of issues) {
    const rev = i.issue_type === "Revert";
    push(i.reported_at, "issue", rev ? `Reverted from ${stepName(i.revert_from_step)} to ${stepName(i.revert_to_step)}` : `Issue reported${i.issue_type ? ` (${i.issue_type})` : ""}`, {
      by: i.reported_by ?? "", tone: "red", detail: rev ? (i.issue ?? "") : [...new Set([i.issue, i.remarks].filter(Boolean))].join(" · "), issueId: i.id,
    });
    if (i.assigned_at && !rev) push(i.assigned_at, "issue", `Issue #${i.id} assigned to ${i.responsible_person || "—"}`, { by: i.assigned_by ?? "", tone: "red" });
    if (i.resolved_at) push(i.resolved_at, "issue", `Issue #${i.id} closed`, { by: i.resolved_by ?? "", tone: "green", detail: i.resolution_remark ?? "" });
  }
  if (row.lostDeal?.at) {
    push(row.lostDeal.at, "issue", "Deal rejected (moved to Lost Deals)", {
      by: row.lostDeal.by ?? "", tone: "red", detail: [row.lostDeal.fromStage ? `From ${stepName(row.lostDeal.fromStage)}` : "", row.lostDeal.reason ?? ""].filter(Boolean).join(" · "),
    });
  }
  for (const h of row.lostDealHistory ?? []) {
    push(h.at, "issue", "Deal rejected (moved to Lost Deals)", {
      by: h.by ?? "", tone: "red", detail: [h.fromStage ? `From ${stepName(h.fromStage)}` : "", h.reason ?? ""].filter(Boolean).join(" · "),
    });
    push(h.restoredAt, "issue", `Deal restored (back to ${stepName(h.fromStage)})`, {
      by: h.restoredBy ?? "", tone: "green", detail: h.reason ? `Earlier rejected: ${h.reason}` : "",
    });
  }
  for (const m of messages) {
    push(m.sent_at ?? m.created_at, "whatsapp", `${m.status === "sent" ? "WhatsApp sent" : "WhatsApp not sent"}: ${String(m.event).replaceAll("_", " ")}`, {
      tone: m.status === "sent" ? "slate" : "amber", detail: m.status === "sent" ? "" : `${m.status}${m.reason ? `: ${m.reason}` : ""}`,
    });
  }
  for (const c of calls) {
    push(c.start_time ?? c.received_at, "call", `${c.call_type === "incoming" ? "Incoming call" : c.call_type === "missed" ? "Missed call" : "Outgoing call"}${c.tag === "unanswered" ? " (not answered)" : ""}`, {
      by: c.called_by ?? "", detail: c.duration_seconds ? `${Math.floor(c.duration_seconds / 60)}m ${c.duration_seconds % 60}s` : "No talk time",
    });
  }
  for (const c of comments) {
    push(c.created_at, "comment", "Comment", {
      by: c.created_by, detail: c.body, tone: "blue", commentId: c.id, files: Array.isArray(c.files) ? c.files : [], edited: !!c.edited_at,
      canEdit: user.role === "admin" || (!!c.created_by_id && c.created_by_id === user.id),
    });
  }
  events.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  return {
    case: {
      id: row.id, customerName: row.customerName, bpScNumber: row.bpScNumber ?? "", mobile: row.mobile ?? "", village: row.village ?? "",
      state: row.state ?? "", branch: row.branch ?? "", dealer: row.dealer ?? "", route: row.route ?? "", productCode: row.productCode ?? "",
      paymentMode: row.steps?.paymentWorkStart?.cashOrLoan || row.steps?.documentReceive?.paymentMode || row.preferredPaymentMode || "", dealAmount: Number(row.dealAmount) || 0, kwWanted: row.kwWanted ?? "",
      stage: row.stage, stageLabel: STAGE_LABEL[row.stage] ?? row.stage, createdAt: iso(row.timestamp),
      assignedTo: row.assignedToName ?? "", leadId: lead?.id ?? row.leadId ?? "",
    },
    steps,
    events,
  };
}
