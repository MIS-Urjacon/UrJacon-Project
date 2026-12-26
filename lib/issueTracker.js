import { db, tx } from "@/lib/pg";
import { STAGE_LABEL } from "@/lib/workflow";
import { addWorkingHours } from "@/lib/workingHours";
import { FIX_DOCUMENTS } from "@/lib/fixDocuments";
import { ISSUE_KINDS, ISSUE_TYPES, SAVED_TYPES } from "@/lib/issues";

// Issues & Problems (table issue_tracker). Step 1: assign a responsible person (8 working hours);
// Step 2: resolution (40 working hours after step 1 was done). The case is never moved.
export const ASSIGN_TAT_HOURS = 8;
export const RESOLVE_TAT_HOURS = 40;

const iso = (v) => (v ? new Date(v).toISOString() : null);

export function shape(r) {
  return {
    id: r.id,
    reportedAt: iso(r.reported_at),
    reportedBy: r.reported_by,
    bpScNumber: r.bp_sc_number,
    caseId: r.case_id,
    customerName: r.customer_name,
    issue: r.issue,
    remarks: r.remarks,
    files: Array.isArray(r.files) ? r.files : [],
    bank: r.bank,
    branch: r.branch,
    dealer: r.dealer,
    responsiblePerson: r.responsible_person,
    assignPlannedAt: iso(r.assign_planned_at),
    assignedAt: iso(r.assigned_at),
    assignedBy: r.assigned_by,
    workingRemark: r.working_remark,
    resolvePlannedAt: iso(r.resolve_planned_at),
    resolvedAt: iso(r.resolved_at),
    resolvedBy: r.resolved_by,
    resolutionRemark: r.resolution_remark,
    pageKey: r.page_key ?? "",
    // Inform Customer: the manual messages sent about this issue
    informs: Array.isArray(r.customer_informs) ? r.customer_informs : [],
    // "Revert": a case sent back to an earlier page (the row closes when the case reaches revertFrom again)
    issueType: r.issue_type ?? "",
    category: r.category ?? "",
    // closed by Reject Issue (shown as Rejected in History)
    rejected: String(r.resolution_remark ?? "").startsWith("Issue rejected"),
    // closed by Reject Deal: the case is a lost deal
    dealLost: String(r.resolution_remark ?? "").startsWith("Deal rejected"),
    revertFrom: r.revert_from_step ?? "",
    revertTo: r.revert_to_step ?? "",
    // true when it came from a case issue (Report Issue / Login Hold / JE reject / Portal revert)
    caseIssue: Boolean(r.case_issue_at),
    caseStage: r.case_stage ?? "",
    // The step the issue is waiting at: "assign", "resolve" or "done".
    step: r.resolved_at ? "done" : r.assigned_at ? "resolve" : "assign",
  };
}

// Issue Type filter. A page issue keeps its type at the start of the text ("<type>: <details>", see linkCaseIssue).
const kindWhere = (sql, kind) => (kind === "Customer issue" ? sql`coalesce(issue_type, '') = '' and case_issue_at is null`
  : ISSUE_TYPES.includes(kind) ? sql`case_issue_at is not null and (issue like ${kind + ":%"} or issue like ${kind === "DISCOM" ? "Portal / DISCOM issue:%" : kind + ":%"})`
  : sql`issue_type = ${kind}`);

// The values offered in the filter dropdowns: only those of the issues the user can see.
export async function issueFilterOptions(scope) {
  const sql = db();
  const visible = !scope || scope.all ? sql`true` : sql`(lower(btrim(responsible_person)) = ${scope.name} or lower(btrim(reported_by)) = ${scope.name})`;
  const column = async (name) => (await sql`select distinct btrim(${sql(name)}) v from issue_tracker where ${visible} and btrim(${sql(name)}) <> '' order by 1`).map((r) => r.v);
  const [responsiblePerson, reportedBy, branch, dealer] = await Promise.all(["responsible_person", "reported_by", "branch", "dealer"].map(column));
  return { responsiblePerson, reportedBy, branch, dealer };
}

export async function listIssues({ tab, q, page, pageSize, scope, category = "", filters = {} }) {
  const sql = db();
  const search = q ? `%${q.toLowerCase()}%` : null;
  // Without the "all" scope only the issues assigned to the user (or reported by them) are listed.
  const visible = !scope || scope.all ? sql`true` : sql`(lower(btrim(responsible_person)) = ${scope.name} or lower(btrim(reported_by)) = ${scope.name})`;
  const where = search
    ? sql`${visible} and lower(concat_ws(' ', id, case_id, bp_sc_number, customer_name, issue, remarks, bank, branch, dealer,
        responsible_person, working_remark, resolution_remark, reported_by)) like ${search}`
    : visible;
  // History = every issue closed by Mark resolved or Reject Issue. A Reject Deal closing ("Deal rejected: ...") belongs to the Lost Deals
  // tab (the case itself), so it is not listed here.
  const [{ pending, history }] = await sql`
    select count(*) filter (where resolved_at is null)::int pending,
      count(*) filter (where resolved_at is not null and resolution_remark not like 'Deal rejected%')::int history
    from issue_tracker where ${where}`;
  const isHistory = tab === "history";
  // Category filter (Pending tab only): "Major", "Minor" or "none" (not set yet).
  const byCategory = !isHistory && ["Major", "Minor", "none"].includes(category);
  // Filters (both tabs). The reported date is compared as the India-time day. The tab counts do not change with them.
  const conditions = [];
  if (byCategory) conditions.push(sql`category = ${category === "none" ? "" : category}`);
  if (ISSUE_KINDS.includes(filters.type)) conditions.push(kindWhere(sql, filters.type));
  if (filters.responsiblePerson) conditions.push(sql`btrim(responsible_person) = ${filters.responsiblePerson}`);
  if (filters.reportedBy) conditions.push(sql`btrim(reported_by) = ${filters.reportedBy}`);
  if (filters.branch) conditions.push(sql`btrim(branch) = ${filters.branch}`);
  if (filters.dealer) conditions.push(sql`btrim(dealer) = ${filters.dealer}`);
  if (filters.reportedFrom) conditions.push(sql`(reported_at at time zone 'Asia/Kolkata')::date >= ${filters.reportedFrom}::date`);
  if (filters.reportedTo) conditions.push(sql`(reported_at at time zone 'Asia/Kolkata')::date <= ${filters.reportedTo}::date`);
  const extra = conditions.reduce((all, c) => sql`${all} and ${c}`, sql``);
  const tabWhere = isHistory ? sql`resolved_at is not null and resolution_remark not like 'Deal rejected%'` : sql`resolved_at is null`;
  const total = conditions.length ? (await sql`select count(*)::int n from issue_tracker where ${where} and ${tabWhere} ${extra}`)[0].n : isHistory ? history : pending;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const cur = Math.min(Math.max(1, page), pages);
  const rows = await sql`
    select issue_tracker.*, (select c.stage from cases c where c.id = issue_tracker.case_id) case_stage
    from issue_tracker where ${where} and ${tabWhere} ${extra}
    order by reported_at asc, id asc
    limit ${pageSize} offset ${(cur - 1) * pageSize}`;
  return { rows: rows.map(shape), total, page: cur, pages, counts: { pending, history } };
}

// The case behind a BP SC Number (if any), to fill customer, branch and dealer in the report form.
export async function findCase(bp) {
  const [c] = await db()`select id, stage, customer_name, village, product_code, branch, dealer, extra #>> '{lostDeal,fromStage}' lost_from from cases where bp_sc_number = ${bp}`;
  return c ? { caseId: c.id, stage: c.stage, lostFrom: c.lost_from ?? "", lostFromLabel: STAGE_LABEL[c.lost_from] ?? c.lost_from ?? "", bpScNumber: bp, village: c.village ?? "", productCode: c.product_code ?? "", customerName: c.customer_name, branch: c.branch ?? "", dealer: c.dealer ?? "" } : null;
}

// BP SC Number suggestions for the report form: this system's cases first, then the imported consumer data
// (suggestion_data) for numbers that are not a case yet. `q` is the digits typed so far (3 or more).
export async function suggestBp(q) {
  const sql = db();
  const cases = await sql`
    select id, bp_sc_number, customer_name, village, branch, dealer from cases
    where bp_sc_number like ${q + "%"} order by bp_sc_number limit 8`;
  const rest = 8 - cases.length;
  const consumers = rest > 0
    ? await sql`select bp_sc_number, customer_name, village from suggestion_data
        where bp_sc_number like ${q + "%"} and bp_sc_number not in ${sql(cases.length ? cases.map((c) => c.bp_sc_number) : [""])}
        order by bp_sc_number limit ${rest}`
    : [];
  return [
    ...cases.map((c) => ({ bpScNumber: c.bp_sc_number, customerName: c.customer_name, village: c.village ?? "", branch: c.branch ?? "", dealer: c.dealer ?? "", caseId: c.id })),
    ...consumers.map((c) => ({ bpScNumber: c.bp_sc_number, customerName: c.customer_name, village: c.village ?? "", branch: "", dealer: "", caseId: "" })),
  ];
}

export async function reportIssue(input, user) {
  const now = new Date();
  const found = await findCase(input.bpScNumber);
  const planned = addWorkingHours(now, ASSIGN_TAT_HOURS);
  const pageKey = input.pageKey ?? "";
  return tx(async (sql) => {
    // The same problem on the same page is not entered twice while the first one is still open.
    const [same] = await sql`
      select id from issue_tracker where bp_sc_number = ${input.bpScNumber} and page_key = ${pageKey} and resolved_at is null
        and lower(btrim(issue)) = ${input.issue.trim().toLowerCase()} limit 1`;
    if (same) return { duplicate: same.id };
    const [row] = await sql`
      insert into issue_tracker (reported_at, reported_by, bp_sc_number, case_id, customer_name, issue, remarks, files, bank, branch, dealer, assign_planned_at, page_key, issue_type)
      values (${now}, ${user.name ?? ""}, ${input.bpScNumber}, ${found?.caseId ?? null}, ${input.customerName || found?.customerName || ""},
        ${input.issue}, ${input.remarks}, ${sql.json(input.files)}, ${input.bank}, ${input.branch || found?.branch || ""},
        ${input.dealer || found?.dealer || ""}, ${planned}, ${pageKey}, ${SAVED_TYPES.includes(input.issueType) ? input.issueType : ""})
      returning *`;
    return shape(row);
  });
}

// A case issue (Report Issue, Login Hold, JE reject, Portal revert) is also tracked here, so both pages show it.
// Never blocks the case flow: a failure is only logged.
// `stays` (Report Issue): the case keeps its place, so this row is the only record and the caller is told if it was not saved.
export async function linkCaseIssue(row, issue, user, { stays = false } = {}) {
  try {
    const at = new Date(issue.reportedAt);
    const planned = addWorkingHours(at, ASSIGN_TAT_HOURS);
    return await tx(async (sql) => {
      if (stays) {
        const [same] = await sql`select id from issue_tracker where case_id = ${row.id} and page_key = ${issue.fromStep} and resolved_at is null
          and lower(btrim(issue)) = ${`${issue.type}: ${issue.description}`.toLowerCase()} limit 1`;
        if (same) return { duplicate: same.id };
      }
      await sql`
        insert into issue_tracker (reported_at, reported_by, bp_sc_number, case_id, customer_name, issue, remarks, files, branch, dealer,
          assign_planned_at, page_key, case_issue_at)
        values (${at}, ${issue.reportedBy ?? user?.name ?? ""}, ${row.bpScNumber}, ${row.id}, ${row.customerName ?? ""},
          ${`${issue.type}: ${issue.description}`}, ${stays ? `Reported from ${issue.fromLabel}. The case stays there.` : `Reported from ${issue.fromLabel}. The case went to Document Receive.`}, ${sql.json(issue.files ?? [])},
          ${row.branch ?? ""}, ${row.dealer ?? ""}, ${planned}, ${issue.fromStep}, ${at})
        on conflict (case_id, case_issue_at) where case_issue_at is not null do nothing`;
      return { ok: true };
    });
  } catch (error) {
    console.error("Could not link the case issue to Issues & Problems", error);
    return { ok: false };
  }
}

// The case issue was fixed (Document Receive / Verification): close the linked row too. A row nobody was
// assigned to is closed by the person who fixed it.
export async function resolveLinkedCaseIssue(caseId, reportedAt, user, remark) {
  try {
    const now = new Date();
    await tx(async (sql) => {
      await sql`
        update issue_tracker set
          assigned_by = case when assigned_at is null then ${user?.name ?? ""} else assigned_by end,
          responsible_person = case when responsible_person = '' then ${user?.name ?? ""} else responsible_person end,
          assigned_at = coalesce(assigned_at, ${now}),
          resolved_at = ${now}, resolved_by = ${user?.name ?? ""}, resolution_remark = ${remark}, updated_at = ${now}
        where case_id = ${caseId} and case_issue_at = ${new Date(reportedAt)} and resolved_at is null`;
    });
  } catch (error) {
    console.error("Could not close the linked Issues & Problems row", error);
  }
}

// A Revert row: created when a case is sent back to an earlier page (lib/revert.js). It is assigned to the person who
// reverted it from the start (so only "resolve" is left, which happens by itself when the case reaches `from` again).
export async function reportRevert({ row, from, to, reason, user }, sql) {
  const run = async (q) => {
    const now = new Date();
    const [created] = await q`
      insert into issue_tracker (reported_at, reported_by, bp_sc_number, case_id, customer_name, issue, remarks, branch, dealer,
        responsible_person, assign_planned_at, assigned_at, assigned_by, working_remark, resolve_planned_at, page_key, issue_type, revert_from_step, revert_to_step)
      values (${now}, ${user.name ?? ""}, ${row.bpScNumber || ""}, ${row.id}, ${row.customerName ?? ""}, ${reason},
        ${`Reverted from ${from.label} to ${to.label}. The data of ${to.label} and of every page after it was deleted and is entered again, step by step.`},
        ${row.branch ?? ""}, ${row.dealer ?? ""}, ${user.name ?? ""}, ${now}, ${now}, ${user.name ?? ""}, ${""}, ${addWorkingHours(now, RESOLVE_TAT_HOURS)},
        ${from.key}, ${"Revert"}, ${from.key}, ${to.key})
      returning *`;
    return shape(created);
  };
  return sql ? run(sql) : tx(run);
}

// The case was reverted again before it got back to the original page: the same row now says where it was sent back to.
export async function updateRevert(issueId, { to, reason, user }, sql) {
  const run = async (q) => {
    const [updated] = await q`
      update issue_tracker set revert_to_step = ${to.key}, updated_at = now(),
        remarks = remarks || ${` Reverted again to ${to.label} (${reason}) by ${user.name ?? ""}.`}
      where id = ${issueId} and resolved_at is null returning *`;
    return updated ? shape(updated) : null;
  };
  return sql ? run(sql) : tx(run);
}

// The case reached the page it was reverted from: the Revert row goes to History. Never blocks the case flow.
export async function resolveRevert(issueId, user, remark) {
  try {
    const now = new Date();
    await tx(async (sql) => {
      await sql`
        update issue_tracker set resolved_at = ${now}, resolved_by = ${user?.name ?? ""}, resolution_remark = ${remark}, updated_at = ${now}
        where id = ${issueId} and resolved_at is null`;
    });
  } catch (error) {
    console.error("Could not close the Revert row", error);
  }
}

export async function getIssue(id) {
  const [row] = await db()`select * from issue_tracker where id = ${id}`;
  return row ? shape(row) : null;
}

// Step 1. Only while nobody is assigned yet (the guard in the update keeps two clicks from both winning).
export async function assignIssue(id, { responsiblePerson, workingRemark }, user) {
  const now = new Date();
  const resolvePlanned = addWorkingHours(now, RESOLVE_TAT_HOURS);
  return tx(async (sql) => {
    const [row] = await sql`
      update issue_tracker set responsible_person = ${responsiblePerson}, working_remark = ${workingRemark},
        assigned_at = ${now}, assigned_by = ${user.name ?? ""}, resolve_planned_at = ${resolvePlanned}, updated_at = ${now}
      where id = ${id} and assigned_at is null returning *`;
    return row ? shape(row) : null;
  });
}

// Step 2. Only after step 1, and only once.
export async function resolveIssue(id, { resolutionRemark }, user) {
  const now = new Date();
  return tx(async (sql) => {
    const [row] = await sql`
      update issue_tracker set resolution_remark = ${resolutionRemark}, resolved_at = ${now}, resolved_by = ${user.name ?? ""}, updated_at = ${now}
      where id = ${id} and assigned_at is not null and resolved_at is null returning *`;
    return row ? shape(row) : null;
  });
}

// Reject Issue: the issue is closed with a reason and moves to History (the case, if any, is not touched). For junk or wrong
// reports. A Revert row is not closed here: it closes by itself when the case reaches the page.
export async function rejectIssue(id, reason, user) {
  const now = new Date();
  const person = user.name ?? "";
  return tx(async (sql) => {
    const [row] = await sql`
      update issue_tracker set
        responsible_person = case when responsible_person = '' then ${person} else responsible_person end,
        assigned_by = case when assigned_at is null then ${person} else assigned_by end,
        assigned_at = coalesce(assigned_at, ${now}),
        resolved_at = ${now}, resolved_by = ${person},
        resolution_remark = ${`Issue rejected: ${reason}`}, updated_at = ${now}
      where id = ${id} and resolved_at is null and coalesce(issue_type, '') <> 'Revert' returning *`;
    return row ? shape(row) : null;
  });
}

// Fix deal: `documents` = { key: [files] } of FIX_DOCUMENTS. The files replace that document's files on the case's latest Document
// Receive row (its file column and, for older saves, the copy kept in `extra`). The case does not move; the replaced files stay in storage
// and the change is written on the issue (remarks). The issue itself is closed by Mark resolved as usual.
const docKeys = (extra, spec) => ({
  obj: spec.obj && extra?.[spec.obj] && typeof extra[spec.obj] === "object" ? spec.obj : null,
  list: spec.extraKey && extra?.[spec.extraKey] !== undefined ? spec.extraKey : null,
});

// The files of every document of a case (for the popup): key, label, files. Cheques / Payment Agreement only when the case has them.
export async function caseDocumentFiles(caseId) {
  const [visit] = await db()`select * from document_receive where case_id = ${caseId} order by attempt desc limit 1`;
  if (!visit) return null;
  const extra = visit.extra ?? {};
  const out = [];
  for (const [key, spec] of Object.entries(FIX_DOCUMENTS)) {
    const k = docKeys(extra, spec);
    if (spec.onlyIfPresent && !k.obj && !k.list) continue;
    const fromCol = spec.col && Array.isArray(visit[spec.col]) ? visit[spec.col] : [];
    const fromExtra = (k.obj && Array.isArray(extra[spec.obj].files) ? extra[spec.obj].files : null) ?? (k.list && Array.isArray(extra[spec.extraKey]) ? extra[spec.extraKey] : []);
    out.push({ key, label: spec.label, files: (fromCol.length ? fromCol : fromExtra).filter((f) => f?.url).map((f) => ({ url: f.url, name: f.name || spec.label, ...(f.type ? { type: f.type } : {}) })) });
  }
  return out;
}

export async function replaceIssueDocuments(issue, documents, user) {
  const keys = Object.keys(documents ?? {}).filter((k) => FIX_DOCUMENTS[k]);
  if (keys.length === 0) return { error: "No document to save" };
  return tx(async (sql) => {
    const [visit] = await sql`select * from document_receive where case_id = ${issue.caseId} order by attempt desc limit 1`;
    if (!visit) return { error: "This case has no Document Receive data to fix" };
    const extra = { ...(visit.extra ?? {}) };
    const set = {};
    const notes = [];
    for (const key of keys) {
      const spec = FIX_DOCUMENTS[key];
      const files = documents[key];
      const k = docKeys(extra, spec);
      if (!spec.col && !k.obj && !k.list) continue;
      const was = (spec.col && Array.isArray(visit[spec.col]) ? visit[spec.col].length : 0) || (k.obj && Array.isArray(extra[spec.obj].files) ? extra[spec.obj].files.length : 0) || (k.list && Array.isArray(extra[spec.extraKey]) ? extra[spec.extraKey].length : 0);
      if (spec.col) set[spec.col] = sql.json(files);
      if (k.obj) extra[spec.obj] = { ...extra[spec.obj], files };
      if (k.list) extra[spec.extraKey] = files;
      notes.push(`${spec.label} (${was} old file${was === 1 ? "" : "s"} replaced by ${files.length})`);
    }
    if (notes.length === 0) return { error: "Nothing to save" };
    set.extra = sql.json(extra);
    await sql`update document_receive set ${sql(set)} where id = ${visit.id}`;
    const note = `${new Date().toISOString().slice(0, 10)}: documents uploaded again by ${user.name ?? ""}: ${notes.join(", ")}.`;
    const [row] = await sql`update issue_tracker set remarks = btrim(remarks || ${" " + note}), updated_at = now() where id = ${issue.id} returning *`;
    return { issue: shape(row) };
  });
}

// Category (Major / Minor / "" = not set), chosen by the person handling the issue. Only an open issue can be (re)categorised.
export async function setIssueCategory(id, category) {
  if (!["", "Major", "Minor"].includes(category)) return { error: "Category must be Major or Minor" };
  const [row] = await db()`update issue_tracker set category = ${category}, updated_at = now() where id = ${id} and resolved_at is null returning *`;
  return row ? { issue: shape(row) } : { error: "This issue is already closed" };
}

// Fix deal: the deal details of the case that can be corrected from the issue (not the state, payment mode or price: they decide the
// case's path). Customer name, mobile, village, address and BP SC Number.
export async function caseDealDetails(caseId) {
  const [c] = await db()`select id, customer_name, mobile, village, address, bp_sc_number, state from cases where id = ${caseId}`;
  return c ? { customerName: c.customer_name ?? "", mobile: c.mobile ?? "", village: c.village ?? "", address: c.address ?? "", bpScNumber: c.bp_sc_number ?? "", state: c.state ?? "" } : null;
}

export async function fixDealDetails(issue, input, user) {
  const cur = await caseDealDetails(issue.caseId);
  if (!cur) return { error: "Case not found" };
  const next = {
    customerName: String(input.customerName ?? cur.customerName).trim(),
    mobile: String(input.mobile ?? cur.mobile).replace(/\D/g, "").slice(-10),
    village: String(input.village ?? cur.village).trim(),
    address: String(input.address ?? cur.address).trim(),
    bpScNumber: String(input.bpScNumber ?? cur.bpScNumber).replace(/\s/g, ""),
  };
  if (!next.customerName) return { error: "Customer Name cannot be empty" };
  if (next.customerName.length > 120 || next.village.length > 120 || next.address.length > 300) return { error: "A value is too long" };
  if (next.mobile && next.mobile.length !== 10) return { error: "Mobile Number must be 10 digits" };
  if (next.bpScNumber !== cur.bpScNumber) {
    const len = { Odisha: 12, Chhattisgarh: 10 }[cur.state];
    if (!/^\d+$/.test(next.bpScNumber) || (len && next.bpScNumber.length !== len)) return { error: `BP SC Number must be ${len ?? "all"} digits${len ? ` for ${cur.state}` : ""}` };
  }
  const labels = { customerName: "Customer Name", mobile: "Mobile Number", village: "Village", address: "Address", bpScNumber: "BP SC Number" };
  const changed = Object.keys(labels).filter((k) => next[k] !== cur[k]);
  if (changed.length === 0) return { error: "Nothing was changed" };
  try {
    return await tx(async (sql) => {
      await sql`update cases set customer_name = ${next.customerName}, mobile = ${next.mobile}, village = ${next.village}, address = ${next.address},
        bp_sc_number = ${next.bpScNumber || null},
        extra = case when ${changed.includes("customerName")}::boolean then coalesce(extra, '{}'::jsonb) || jsonb_build_object('previousCustomerNames',
          coalesce(extra -> 'previousCustomerNames', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('name', ${cur.customerName}::text, 'changedAt', now(), 'changedBy', ${user.name ?? ""}::text, 'step', 'fixDeal')))
          else extra end
        where id = ${issue.caseId}`;
      const note = `${new Date().toISOString().slice(0, 10)}: deal corrected by ${user.name ?? ""}: ${changed.map((k) => `${labels[k]} "${cur[k]}" -> "${next[k]}"`).join(", ")}.`;
      const [row] = await sql`update issue_tracker set remarks = btrim(remarks || ${" " + note}),
        bp_sc_number = ${changed.includes("bpScNumber") ? next.bpScNumber : issue.bpScNumber}, customer_name = ${next.customerName}, updated_at = now()
        where id = ${issue.id} returning *`;
      return { issue: shape(row), details: next };
    });
  } catch (error) {
    if (error.code === "23505") return { error: "This BP SC Number is already used by another case" };
    throw error;
  }
}
