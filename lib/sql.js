import { db, tx, columnMeta } from "@/lib/pg";
import { HOLD_REASONS } from "@/lib/processConfig";
import { requestedFilterFields, sqlTableFilters, tableFilterOptions } from "@/lib/tablePagination";

// Storage on the tables of prisma/schema.prisma (Supabase Postgres). Every function turns the rows back into
// exactly the object shape the app has always used, so the API output does not change.
//
// Rule used everywhere: a value goes into its column (or the attachments table for files) when it fits the
// column; anything else (an empty text, a value of another type, a key the table has no column for) is kept
// unchanged in the row's `extra` jsonb. Book-keeping lives in extra._db (keys that were absent, overrides,
// the original submit time of a held step, ...), so reading gives back the same object that was saved.

const iso = (v) => (v ? new Date(v).toISOString() : null);
const snake = (k) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const empty = (o) => !o || Object.keys(o).length === 0;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/; // <input type="datetime-local">, India time

// Does a JS value fit a column exactly (so reading it back gives the same value)?
function fits(value, meta) {
  if (value === undefined || value === null || !meta) return false;
  switch (meta.type) {
    case "text":
      return typeof value === "string" && value !== "";
    case "numeric":
      return typeof value === "number" && Number.isFinite(value) && (meta.scale == null || Number(value.toFixed(meta.scale)) === value);
    case "integer":
    case "bigint":
      return Number.isInteger(value);
    case "date":
      return typeof value === "string" && DATE_RE.test(value) && !isNaN(Date.parse(value));
    case "timestamp with time zone":
      return typeof value === "string" && ISO_RE.test(value) && !isNaN(Date.parse(value));
    case "boolean":
      return typeof value === "boolean";
    case "jsonb":
      return typeof value === "object" && (Array.isArray(value) ? value.length > 0 : Object.keys(value).length > 0);
    default:
      return typeof value === "string" && value !== "";
  }
}
// JSON (to_jsonb) value of a column back to the app value.
const fromCol = (v, meta) => (v === null || v === undefined ? null : meta?.type === "timestamp with time zone" ? iso(v) : v);

// India time <-> UTC for the datetime-local follow-up dates.
const localToIso = (v) => new Date(`${v}:00+05:30`).toISOString();
const isoToLocal = (v) => new Date(new Date(v).getTime() + 5.5 * 3600e3).toISOString().slice(0, 16);

// Files: [{ url, name, type? }] <-> attachments rows.
const fileFits = (f) =>
  isObj(f) && typeof f.url === "string" && f.url !== "" && typeof f.name === "string" &&
  Object.keys(f).every((k) => ["url", "name", "type"].includes(k)) && (f.type === undefined || (typeof f.type === "string" && f.type !== ""));
const filesFit = (list) => Array.isArray(list) && list.length > 0 && list.every(fileFits);
const fileOut = (a) => ({ url: a.path, name: a.name, ...(a.mime_type ? { type: a.mime_type } : {}) });

const jsonb = (sql, row, meta) => {
  const out = {};
  for (const [k, v] of Object.entries(row)) out[k] = meta[k]?.type === "jsonb" && v !== null && v !== undefined ? sql.json(v) : v;
  return out;
};
async function upsert(sql, table, row, conflict) {
  const meta = (await columnMeta())[table];
  const data = jsonb(sql, row, meta);
  const cols = Object.keys(data);
  const upd = cols.filter((c) => !conflict.includes(c));
  if (!upd.length) return sql`insert into ${sql(table)} ${sql(data, cols)} on conflict (${sql(conflict)}) do nothing`;
  return sql`insert into ${sql(table)} ${sql(data, cols)} on conflict (${sql(conflict)}) do update set ${sql(data, upd)}`;
}

// A value of a master-linked dropdown that is not in the list yet is added as an inactive master value,
// so the foreign key always holds and the dropdown lists stay as the admin set them.
async function ensureMaster(sql, type, value) {
  if (typeof value !== "string" || !value) return;
  await sql`insert into masters (type, value, sort_order, active) values (${type}, ${value}, 1000, false) on conflict (type, value) do nothing`;
}

// Replace the attachments of one owner (only when they changed).
async function writeFiles(sql, owner, wanted, now) {
  const where = Object.entries(owner).map(([k, v]) => sql`${sql(k)} = ${v}`).reduce((a, b) => sql`${a} and ${b}`);
  const kinds = Object.keys(wanted);
  const nullOwners = ["lead_id", "case_id", "quotation_id", "issue_id"].filter((k) => !(k in owner));
  const nulls = nullOwners.reduce((a, k) => sql`${a} and ${sql(k)} is null`, sql``);
  const have = await sql`select id, kind, position, path, name, mime_type from attachments where ${where} ${nulls} and kind in ${sql(kinds.length ? kinds : ["-"])} order by kind, position`;
  const want = [];
  for (const [kind, list] of Object.entries(wanted)) (list ?? []).forEach((f, i) => want.push({ kind, position: i, path: f.url, name: f.name, mime_type: f.type ?? "" }));
  const key = (r) => `${r.kind}|${r.position}|${r.path}|${r.name}|${r.mime_type}`;
  if (same(have.map(key).sort(), want.map(key).sort())) return;
  if (have.length) await sql`delete from attachments where id in ${sql(have.map((r) => r.id))}`;
  if (want.length) await sql`insert into attachments ${sql(want.map((r) => ({ ...owner, ...r, created_at: now })))}`;
}

// ===================================================================== case pages
// app field -> detail column (same name in snake_case unless given), files -> attachments kind.
const S = (table, fields = [], extra = {}) => ({ table, fields, ...extra });
const STEP_DETAIL = {
  documentReceive: S("document_receive", ["receivedThrough", "receivedDate", "systemType", "paymentMode", "correctionType", "correctionReason", "verificationResult"], { files: { terracePhotoFiles: "terracePhotoFiles", ownershipFiles: "ownershipFiles" }, custom: "documentReceive" }),
  nameCheck: S("document_verification", [], { custom: "nameCheck" }),
  login: S("login_pmsg", ["loginCheck", "applicationNo", "route"]),
  nameCorrection: S("name_correction", ["correctedName"], { files: { correctionFiles: "correctionFiles" } }),
  ownerChange: S("owner_change", ["newOwnerName", "previousOwnerName"], { files: { ownerFiles: "ownerFiles" } }),
  agreementUpload: S("make_agreement", ["agreementDate", "stampAmount"], { files: { agreementFiles: "agreementFiles" } }),
  siteSurvey: S("survey_list", ["surveyDate", "surveyorName", "smartMeterPresent", "materialNeeded", "phaseType", "connectionCategory", "meterType", "roofType", "mountingType", "structureSize", "roofOrientation", "roofCondition", "roofAge", "usableArea", "shading", "accessDetails", "materialsAvailable", "panelInverterDistance", "inverterDbDistance", "earthingDistance", "ventilation", "wifiLan", "vehicleAccess", "ladderNeeded", "storageAvailable", "obstacles", "installationDate", "photosTaken", "surveyorRemarks"], { files: { photoPdf: "photoFiles" } }),
  paymentWorkStart: S("payment_work_start", [["cashOrLoan", "payment_mode"], "corridor"]),
  janSamarth: S("jansamarth", ["approvalDate"], { files: { bankFileFiles: "bankFileFiles", quotationFiles: "quotationFiles" } }),
  bankFileReady: S("bank_file_ready", ["bank", "bankBranch", "bankQuotation", "responsiblePerson", "bankRoute", "bankOffice"], { masters: { responsiblePerson: "responsiblePerson", bankRoute: "route" } }),
  fileSubmission: S("file_submission", [], { files: { submissionFiles: "submissionFiles" } }),
  loanIssue: S("phs_loan_decision", ["loanDecision", "sanctionedAmount", "rejectionReason"]),
  firstInstallment: S("bank_70_percent", [["amount", "amount_received"]]),
  receiveDp: S("down_payment", [["amount", "amount_received"]]),
  cashAskPayment: S("ask_90_percent_payment"),
  cashPaymentReceived: S("90_percent_payment_received", ["paymentReceived"]),
  cashApproval: S("check_for_approval", ["approver"], { files: { images: "approvalFiles" } }),
  subsidyChequeReady: S("subsidy_cheque_docs", ["balanceAmount", "balanceReceived", "centralChequeNo", "stateChequeNo", "agreementConfirmed"]),
  cashReceipt: S("accounts_cash_receipt", ["receiptStatus", "receiptNo", "amountReceived", "receiptDate", "signedBy"], { files: { receiptFiles: "receiptFiles", invoiceFiles: "invoiceFiles" } }),
  dispatch: S("dispatch", ["dispatchDate", "materialList", "dispatchedBy", "deliveredBy", "tpwodlReference"]),
  assignInstaller: S("assign_installer", ["installerName", "assignDate"], { masters: { installerName: "installer" } }),
  installationComplete: S("installation_pending", ["installationDate", "installerName"], { files: { panelSerialFiles: "panelSerialFiles", inverterSerialFiles: "inverterSerialFiles", plantGeotagFiles: "plantGeotagFiles" }, masters: { installerName: "installer" } }),
  billDcr: S("bill_dcr", ["billNo", "dcrNo", "documentDate"], { files: { invoiceFiles: "invoiceFiles", dcrFiles: "dcrFiles", workCompletionFiles: "workCompletionFiles" } }),
  portalInstallation: S("portal_submission", ["applicationNo", "submissionDate"], { files: { portalFiles: "portalFiles" } }),
  inspectionFile: S("inspection_filing", ["inspectionRoute", "filedDate", "filedBy", "routeLeadTime"], { files: { inspectionFiles: "inspectionFiles" } }),
  meterInspection: S("meter_installation", [], { files: { meterImages: "meterImages", meterGeotagFiles: "meterGeotagFiles" } }),
  jeInspection: S("je_site_inspection", ["jeVisitDate", "jeApproval"]),
  generationWifi: S("plant_commissioning", ["configurationDate", "inverterId", "loginShared", "plantSwitchedOn"]),
  portalInspectionApproval: S("portal_approval", ["portalStatus", "portalApprovalDate", "reverification", "duplicateSerial"]),
  tariffCheck: S("tariff_code_check"),
  makeReference: S("make_reference"),
  handover: S("handover", [], { files: { receiptFiles: "receiptFiles", warrantyFiles: "warrantyFiles", consumerAgreementFiles: "consumerAgreementFiles" } }),
  finalBankFile: S("final_30_percent_file", ["submittedDate"], { files: { finalBankFiles: "finalBankFiles" } }),
  finalBankPayment: S("final_30_percent_received", ["amount", "receivedDate"]),
  subsidyRedeem: S("subsidy_redeem", ["redeemDate", "subsidyReference"]),
  subsidyDisbursal: S("subsidy_disbursal", ["centralDisbursalDate", "stateDisbursalDate"]),
  chequeDeposit: S("cheque_deposit", ["centralDepositDate", "stateDepositDate", "chequeStatus"]),
  balanceClearance: S("balance_clearance", ["totalAmount", "discount", "amountReceived", "remainingBalance", "clearanceDate"]),
  warranty: S("warranty_handover", ["balanceStatus", "balanceDue", "balanceRecovered", "warrantyType", "tataWarrantyReference", "panelWarrantyDcr", "inverterRegistration", "warrantyDate", "handoverKitGiven"], { yesNo: ["handoverKitGiven"] }),
};
for (const d of Object.values(STEP_DETAIL)) d.fields = d.fields.map((f) => (Array.isArray(f) ? f : [f, snake(f)]));
const DOCS = ["aadhaar", "pan", "passbook", "bill"];
// Files uploaded on a case page live in that page's own table: one jsonb column per upload field ([{url, name, type?}]),
// named like the field in snake_case (ownershipFiles -> document_receive.ownership_files).
const fileCol = (kind) => snake(kind);
const stepFileKinds = (spec) => [...Object.values(spec.files ?? {}), ...(spec.custom === "documentReceive" ? DOCS.map((d) => `${d}Files`) : [])];
const DOC_STATUS = ["Proper", "Correction Required"];
const WORK_STATUS = ["Done", "Not Done", "Send For Approval"];
const PRICING = [["kw", "system_size_kw"], ["price", "system_price"], ["centralSubsidy", "central_subsidy"], ["stateSubsidy", "state_subsidy"], ["productCode", "product_code"], ["panelBrand", "brand"]];
const DETAIL_TABLES = [...new Set(Object.values(STEP_DETAIL).map((d) => d.table).filter(Boolean))];
// Every page has ONE table that holds both its visit columns (arrived / planned / actual / closed / hold / submitted ...) and its own
// fields. A case's visits to a page are the rows (case_id, attempt) of that table. (Before 2026-12-11 the visit columns were in case_steps.)
export const pageTable = (key) => STEP_DETAIL[key]?.table;
const VISIT_COLS = ["case_id", "attempt", "timestamp", "planned_date", "actual_date", "closed_at", "hold_code", "hold_reason", "retry_date", "work_status", "remark", "submitted_by", "extra", "version"];
// All visits (with the page's own fields as one json) of the given cases, or of every case.
async function readPageRows(sql, caseIds) {
  const parts = Object.entries(STEP_DETAIL).filter(([, d]) => d.table).map(([key, d]) =>
    `select '${key}'::text step_key, to_jsonb(t) j from public."${d.table}" t ${caseIds ? "where t.case_id = any($1::text[])" : ""}`);
  const rows = await (caseIds ? sql.unsafe(parts.join(" union all "), [caseIds]) : sql.unsafe(parts.join(" union all ")));
  return rows.map((r) => ({ j: { ...r.j, step_key: r.step_key } })).sort((a, b) => (a.j.case_id < b.j.case_id ? -1 : a.j.case_id > b.j.case_id ? 1 : a.j.step_key < b.j.step_key ? -1 : a.j.step_key > b.j.step_key ? 1 : a.j.attempt - b.j.attempt));
}

let canHoldPromise;
const canHold = () => (canHoldPromise ??= db()`select step_key from steps where can_hold`.then((r) => new Set(r.map((x) => x.step_key))).catch((e) => { canHoldPromise = undefined; throw e; }));

// One submitted step object -> the page row's own columns + files + extra.
async function splitStep(key, s, meta, sql) {
  const spec = STEP_DETAIL[key];
  const used = new Set(["status", "submittedAt", "submittedBy", "workStatus", "remark", "holdCode", "holdReason", "retryDate"]);
  const extra = {};
  const detail = {};
  const files = {};
  const dm = spec.table ? meta[spec.table] : {};
  const put = (appKey, col, value) => {
    used.add(appKey);
    if (value === undefined) return;
    if (fits(value, dm[col])) detail[col] = value;
    else extra[appKey] = value;
  };
  for (const [appKey, col] of spec.fields) {
    let v = s[appKey];
    if (spec.yesNo?.includes(appKey) && (v === "Yes" || v === "No")) {
      used.add(appKey);
      detail[col] = v === "Yes";
      continue;
    }
    if (spec.masters?.[appKey] && fits(v, dm[col])) await ensureMaster(sql, spec.masters[appKey], v);
    put(appKey, col, v);
  }
  for (const [appKey, kind] of Object.entries(spec.files ?? {})) {
    used.add(appKey);
    if (s[appKey] === undefined) continue;
    if (filesFit(s[appKey])) files[kind] = s[appKey];
    else extra[appKey] = s[appKey];
  }
  if (spec.custom === "documentReceive") {
    for (const d of DOCS) {
      const o = s[d];
      used.add(d);
      if (o === undefined) continue;
      const ok = isObj(o) && Object.keys(o).every((k) => ["name", "matched", "files", "reviewStatus"].includes(k)) &&
        typeof o.name === "string" && o.name !== "" && (o.matched === null || typeof o.matched === "boolean") &&
        (o.files === undefined || Array.isArray(o.files)) && (o.reviewStatus === undefined || DOC_STATUS.includes(o.reviewStatus));
      if (!ok) { extra[d] = o; continue; }
      detail[`${d}_name`] = o.name;
      detail[`${d}_matched`] = o.matched;
      if (o.reviewStatus) detail[`${d}_status`] = o.reviewStatus;
      if (filesFit(o.files)) files[`${d}Files`] = o.files;
      else extra[`${d}Files`] = o.files ?? null; // [] or missing files list
    }
    used.add("documentReviews");
    if (s.documentReviews !== undefined) {
      const derived = Object.fromEntries(DOCS.filter((d) => detail[`${d}_status`]).map((d) => [d, detail[`${d}_status`]]));
      if (!same(sortKeys(s.documentReviews), sortKeys(derived))) extra.documentReviews = s.documentReviews;
      else extra._docReviews = true;
    }
    used.add("pricing");
    if (s.pricing !== undefined) {
      if (!isObj(s.pricing)) extra.pricing = s.pricing;
      else {
        const rest = {};
        for (const [k, v] of Object.entries(s.pricing)) {
          const col = PRICING.find(([a]) => a === k)?.[1];
          if (col && fits(v, dm[col])) detail[col] = v;
          else rest[k] = v;
        }
        extra.pricing = rest; // the rest of the pricing object (always kept, so {} stays {})
        extra._pricing = true;
      }
    }
  }
  if (spec.custom === "nameCheck") {
    used.add("verified");
    const v = s.verified;
    if (isObj(v) && same(Object.keys(v).sort(), [...DOCS].sort()) && DOCS.every((d) => typeof v[d] === "boolean")) {
      for (const d of DOCS) detail[`${d}_verified`] = v[d];
    } else if (v !== undefined) extra.verified = v;
  }
  for (const [k, v] of Object.entries(s)) if (!used.has(k)) extra[k] = v;
  return { detail, files, extra };
}
const canonical = (v) => (Array.isArray(v) ? v.map(canonical) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])])) : v);
const sortKeys = (o) => (isObj(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])) : o);

// Detail row (jsonb) + files + extra -> the step object the app uses.
function joinStep(key, cs, detailJson, files, meta) {
  const spec = STEP_DETAIL[key];
  const ex = { ...(cs.extra ?? {}) };
  const book = ex._db ?? {};
  delete ex._db;
  const s = {};
  const dm = spec.table ? meta[spec.table] : {};
  if (cs.work_status !== null) s.workStatus = cs.work_status;
  if (cs.remark !== null) s.remark = cs.remark;
  if (cs.hold_code !== null) s.holdCode = cs.hold_code;
  if (cs.hold_reason !== null && !book.autoHold) s.holdReason = cs.hold_reason;
  if (cs.retry_date !== null) s.retryDate = cs.retry_date;
  const d = detailJson ?? {};
  for (const [appKey, col] of spec.fields) {
    if (d[col] === null || d[col] === undefined) continue;
    s[appKey] = spec.yesNo?.includes(appKey) ? (d[col] ? "Yes" : "No") : fromCol(d[col], dm[col]);
  }
  for (const [appKey, kind] of Object.entries(spec.files ?? {})) if (files[kind]?.length) s[appKey] = files[kind];
  if (spec.custom === "documentReceive") {
    for (const doc of DOCS) {
      const hasName = d[`${doc}_name`] !== null && d[`${doc}_name`] !== undefined;
      // Documents migrated from Bitrix have files but no printed name: still show them.
      if (!hasName && !(files[`${doc}Files`]?.length)) continue;
      s[doc] = {
        name: hasName ? d[`${doc}_name`] : "",
        matched: d[`${doc}_matched`],
        files: files[`${doc}Files`] ?? ex[`${doc}Files`] ?? [],
        ...(d[`${doc}_status`] ? { reviewStatus: d[`${doc}_status`] } : {}),
      };
      if (ex[`${doc}Files`] !== undefined && ex[`${doc}Files`] === null) delete s[doc].files;
      delete ex[`${doc}Files`];
    }
    if (ex._docReviews) s.documentReviews = Object.fromEntries(DOCS.filter((x) => d[`${x}_status`]).map((x) => [x, d[`${x}_status`]]));
    delete ex._docReviews;
    if (ex._pricing) {
      const p = { ...(ex.pricing ?? {}) };
      for (const [k, col] of PRICING) if (d[col] !== null && d[col] !== undefined) p[k] = d[col];
      ex.pricing = p;
    }
    delete ex._pricing;
  }
  if (spec.custom === "nameCheck" && DOCS.every((x) => typeof d[`${x}_verified`] === "boolean")) {
    s.verified = Object.fromEntries(DOCS.map((x) => [x, d[`${x}_verified`]]));
  }
  Object.assign(s, ex);
  s.status = book.status ?? (cs.actual_date ? "done" : "hold");
  s.submittedAt = book.submittedAt !== undefined ? book.submittedAt : iso(cs.actual_date);
  s.submittedBy = cs.submitted_by ?? (book.submittedBy !== undefined ? book.submittedBy : null);
  return s;
}

const hasSubmission = (cs) => cs.submitted_by !== null || cs.extra?._db?.sub === true;

// ===================================================================== cases
// Case keys stored in columns since the first version (read with the old defaults).
const CASE_COLS = { id: "id", timestamp: "timestamp", leadId: "lead_id", bpScNumber: "bp_sc_number", customerName: "customer_name", village: "village", productCode: "product_code", branch: "branch", dealer: "dealer", liaisoning: "liaisoning", route: "route", dealAmount: "deal_amount", preferredPaymentMode: "preferred_payment_mode", leadSource: "lead_source", stage: "stage" };
// Keys with a column now; read back only when the saved case had them.
const CASE_NEW = { mobile: "mobile", email: "email", address: "address", state: "state", latitude: "latitude", longitude: "longitude", locationAccuracy: "location_accuracy", locationCapturedAt: "location_captured_at", leadDate: "lead_date", fieldStaff: "field_staff", commission: "commission", kwWanted: "kw_wanted", quotationCentralSubsidy: "central_subsidy", quotationStateSubsidy: "state_subsidy", brand: "brand", workflowVersion: "workflow_version" };
const CASE_MASTERS = { branch: "branch", dealer: "dealer", liaisoning: "liaisoning", route: "route" };
const CASE_SPECIAL = ["steps", "schedule", "issues", "issue", "paymentDetailsSent", "ownershipDocument"];

const ISSUE_KEYS = ["open", "fromStep", "fromLabel", "type", "description", "files", "reportedAt", "reportedBy", "resolvedAt", "resolvedBy"];
const issueFits = (i) =>
  isObj(i) && Object.keys(i).every((k) => ISSUE_KEYS.includes(k)) && typeof i.open === "boolean" && typeof i.fromStep === "string" && STEP_DETAIL[i.fromStep] &&
  typeof i.type === "string" && typeof i.description === "string" && ISO_RE.test(i.reportedAt ?? "") && typeof i.reportedBy === "string" &&
  (i.fromLabel === undefined || typeof i.fromLabel === "string") && (i.files === undefined || (Array.isArray(i.files) && (i.files.length === 0 || filesFit(i.files)))) &&
  (i.resolvedAt === undefined || ISO_RE.test(i.resolvedAt)) && (i.resolvedBy === undefined || typeof i.resolvedBy === "string") && (i.open || i.resolvedAt !== undefined);
const PAY_KEYS = ["at", "by", "channel", "mobile", "amount", "message"];
const payFits = (p) => isObj(p) && same(Object.keys(p).sort(), [...PAY_KEYS].sort()) && ISO_RE.test(p.at) && ["by", "channel", "mobile", "message"].every((k) => typeof p[k] === "string") && typeof p.amount === "number" && p.amount >= 0;

async function loadCases(caseIds, sql = db()) {
  const meta = await columnMeta();
  const scoped = caseIds !== undefined;
  if (scoped && !caseIds.length) return [];
  const [cases, steps, files, issues, pays] = await Promise.all([
    sql`select to_jsonb(c) j from cases c ${scoped ? sql`where id in ${sql(caseIds)}` : sql``} order by id`,
    readPageRows(sql, scoped ? caseIds : undefined),
    sql`select * from attachments where ${scoped ? sql`case_id in ${sql(caseIds)}` : sql`case_id is not null`} order by kind, position`,
    sql`select to_jsonb(i) j from issues i ${scoped ? sql`where case_id in ${sql(caseIds)}` : sql``} order by reported_at, id`,
    sql`select to_jsonb(p) j from payment_details_sent p ${scoped ? sql`where case_id in ${sql(caseIds)}` : sql``} order by sent_at, id`,
  ]);
  const filesBy = { issue: new Map(), case: new Map() };
  for (const a of files) {
    const [map, id] = a.issue_id ? [filesBy.issue, a.issue_id] : [filesBy.case, a.case_id];
    if (!map.has(id)) map.set(id, {});
    (map.get(id)[a.kind] ??= []).push(fileOut(a));
  }
  const group = (rows, k) => {
    const m = new Map();
    for (const { j } of rows) (m.get(j[k]) ?? m.set(j[k], []).get(j[k])).push(j);
    return m;
  };
  const stepsBy = group(steps, "case_id");
  const issuesBy = group(issues, "case_id");
  const paysBy = group(pays, "case_id");
  return cases.map(({ j: r }) => {
    const ex = { ...(r.extra ?? {}) };
    const book = ex._db ?? {};
    delete ex._db;
    const c = { ...ex, [CASE_REVISION]: r.version };
    for (const [k, col] of Object.entries(CASE_COLS)) {
      const v = r[col];
      c[k] = k === "timestamp" ? iso(v) : k === "dealAmount" ? Number(v) || 0 : v ?? (k === "leadId" ? null : "");
    }
    for (const [k, v] of Object.entries(book.override ?? {})) c[k] = v;
    const absent = new Set(book.absent ?? []);
    for (const [k, col] of Object.entries(CASE_NEW)) {
      if (absent.has(k) || k in (book.override ?? {})) continue;
      c[k] = fromCol(r[col], meta.cases[col]);
    }
    if (!absent.has("ownershipDocument") && !("ownershipDocument" in (book.override ?? {}))) c.ownershipDocument = filesBy.case.get(r.id)?.ownershipDocument ?? [];
    // issues and payment log
    const iss = (issuesBy.get(r.id) ?? []).map((i) => ({
      open: i.status === "open",
      fromStep: i.from_step,
      fromLabel: i.from_label,
      type: i.issue_type,
      description: i.details,
      files: filesBy.issue.get(i.id)?.files ?? [],
      reportedAt: iso(i.reported_at),
      reportedBy: i.reported_by,
      ...(i.resolved_at ? { resolvedAt: iso(i.resolved_at) } : {}),
      ...(i.resolved_by ? { resolvedBy: i.resolved_by } : {}),
    }));
    for (const [n, shape] of Object.entries(book.issueShape ?? {})) {
      if (!iss[n]) continue;
      for (const k of shape.absent ?? []) delete iss[n][k];
      Object.assign(iss[n], shape.override ?? {});
    }
    if (!("issues" in (book.override ?? {})) && !absent.has("issues") && iss.length) c.issues = iss;
    if (!("issue" in (book.override ?? {})) && !absent.has("issue") && iss.length) c.issue = c.issues?.[c.issues.length - 1] ?? iss[iss.length - 1];
    const ps = (paysBy.get(r.id) ?? []).map((p) => ({ at: iso(p.sent_at), by: p.sent_by, channel: p.channel, mobile: p.mobile, amount: p.amount === null ? null : Number(p.amount), message: p.message }));
    if (!("paymentDetailsSent" in (book.override ?? {})) && ps.length) c.paymentDetailsSent = ps;
    // steps and schedule
    c.steps = { ...(book.steps ?? {}) };
    c.schedule = { ...(book.schedule ?? {}) };
    const byKey = new Map();
    for (const s of stepsBy.get(r.id) ?? []) (byKey.get(s.step_key) ?? byKey.set(s.step_key, []).get(s.step_key)).push(s);
    for (const [key, list] of byKey) {
      const latest = list[list.length - 1];
      const lb = latest.extra?._db ?? {};
      if (!lb.noSchedule) {
        c.schedule[key] = { timestamp: lb.ts ?? iso(latest.timestamp), plannedDate: lb.planned !== undefined ? lb.planned : iso(latest.planned_date), actualDate: lb.actual !== undefined ? lb.actual : iso(latest.actual_date) };
      }
      const sub = [...list].reverse().find(hasSubmission);
      if (sub) {
        const detail = sub.j ?? sub; // the page row holds the visit and the page's own fields
        const pageFiles = {};
        for (const kind of stepFileKinds(STEP_DETAIL[key])) if (Array.isArray(detail?.[fileCol(kind)]) && detail[fileCol(kind)].length) pageFiles[kind] = detail[fileCol(kind)];
        c.steps[key] = joinStep(key, sub, detail, pageFiles, meta);
      }
    }
    if (book.stepOrder) c.steps = Object.fromEntries(book.stepOrder.filter((k) => k in c.steps).map((k) => [k, c.steps[k]]).concat(Object.entries(c.steps).filter(([k]) => !book.stepOrder.includes(k))));
    return c;
  });
}

export async function sqlReadCases(ids, transaction) {
  return loadCases(ids, transaction);
}

export async function sqlGetCase(id) {
  return (await loadCases([id]))[0] ?? null;
}

export async function sqlCaseNumberExists(bpScNumber, exceptId) {
  const [row] = await db()`select 1 from cases where bp_sc_number = ${bpScNumber} and id <> ${exceptId} limit 1`;
  return Boolean(row);
}

export async function sqlConvertLead(id, prepare) {
  await Promise.all([columnMeta(), canHold()]);
  return tx(async (sql) => {
    const [locked] = await sql`select id from leads where id = ${id} for update`;
    const lead = locked ? (await loadLeads([id], sql))[0] : null;
    const result = prepare(lead);
    if (result.error) return result;
    const { record } = result;
    record.id = await nextRecordId("case", sql);
    await sqlSaveCase(record, sql, { insert: true });
    await sql`update leads set status = 'converted', converted_case_id = ${record.id}, converted_at = ${record.timestamp},
      updated_at = ${record.timestamp}, updated_by = ${result.updatedBy} where id = ${id}`;
    return {
      record,
      lead: { ...lead, status: "converted", convertedCaseId: record.id, convertedAt: record.timestamp,
        updatedAt: record.timestamp, updatedBy: result.updatedBy },
    };
  });
}

// Kept on the server-side record and omitted from JSON and persisted extra fields.
const CASE_REVISION = Symbol("case revision");

export async function sqlSaveCase(c, transaction, { insert = false, checkRevision = false } = {}) {
  const meta = await columnMeta();
  const holdable = await canHold();
  const now = new Date().toISOString();
  // What is stored now: only the parts that changed are written (a step submit touches one or two pages).
  const prev = insert ? null : (await loadCases([c.id], transaction))[0] ?? null;
  const unchanged = (a, b) => same(canonical(a), canonical(b));
  await (transaction ? (run) => run(transaction) : tx)(async (sql) => {
    // ---- the case row
    const cm = meta.cases;
    const row = { id: c.id, updated_at: now };
    const book = { absent: [], override: {} };
    const extra = {};
    for (const [k, col] of Object.entries(CASE_COLS)) {
      const v = c[k];
      if (k === "id") continue;
      if (fits(v, cm[col]) && !(k === "dealAmount" && v < 0)) row[col] = v;
      else if (v === undefined || v === null || v === "") row[col] = cm[col].nullable ? null : k === "dealAmount" ? 0 : "";
      else book.override[k] = v;
      if (k === "dealAmount" && typeof v === "number" && v === 0) row[col] = 0;
    }
    if (!row.timestamp) row.timestamp = now;
    for (const [k, col] of Object.entries(CASE_NEW)) {
      const v = c[k];
      if (!(k in c)) book.absent.push(k);
      else if (fits(v, cm[col]) && !(k === "state" && !["Chhattisgarh", "Odisha"].includes(v))) row[col] = v;
      else book.override[k] = v;
    }
    for (const [k, type] of Object.entries(CASE_MASTERS)) if (row[k]) await ensureMaster(sql, type, row[k]);
    for (const [k, v] of Object.entries(c)) if (!(k in CASE_COLS) && !(k in CASE_NEW) && !CASE_SPECIAL.includes(k)) extra[k] = v;
    // ownership document
    let ownership;
    if (!("ownershipDocument" in c)) book.absent.push("ownershipDocument");
    else if (filesFit(c.ownershipDocument)) ownership = c.ownershipDocument;
    else book.override.ownershipDocument = c.ownershipDocument;
    // issues
    const issues = c.issues;
    let issueRows = [];
    if (issues === undefined) book.absent.push("issues");
    else if (Array.isArray(issues) && issues.every(issueFits)) issueRows = issues;
    else book.override.issues = issues;
    if (c.issue === undefined) { if (issueRows.length) book.absent.push("issue"); }
    else if (!issueRows.length || !same(c.issue, issueRows[issueRows.length - 1])) book.override.issue = c.issue;
    // payment details sent
    let payRows = [];
    if (c.paymentDetailsSent !== undefined) {
      if (Array.isArray(c.paymentDetailsSent) && c.paymentDetailsSent.length && c.paymentDetailsSent.every(payFits)) payRows = c.paymentDetailsSent;
      else book.override.paymentDetailsSent = c.paymentDetailsSent;
    }
    // steps whose key is not a page of the steps table stay in extra
    const known = (k) => Boolean(STEP_DETAIL[k]);
    const odd = { steps: {}, schedule: {} };
    for (const [k, v] of Object.entries(c.steps ?? {})) if (!known(k)) odd.steps[k] = v;
    for (const [k, v] of Object.entries(c.schedule ?? {})) if (!known(k)) odd.schedule[k] = v;
    if (!empty(odd.steps)) book.steps = odd.steps;
    if (!empty(odd.schedule)) book.schedule = odd.schedule;
    const order = Object.keys(c.steps ?? {});
    if (order.length) book.stepOrder = order;
    // issue objects without fromLabel / files keep that shape
    const shapes = {};
    issueRows.forEach((i, n) => {
      const absent = ["fromLabel", "files"].filter((k) => !(k in i));
      if (absent.length) shapes[n] = { absent };
    });
    if (!empty(shapes)) book.issueShape = shapes;
    if (empty(book.override)) delete book.override;
    if (!book.absent.length) delete book.absent;
    row.extra = { ...extra, ...(empty(book) ? {} : { _db: book }) };
    if (empty(row.extra)) row.extra = null;
    const { id: caseId, ...caseValues } = jsonb(sql, row, cm);
    if (insert) await sql`insert into cases ${sql({ id: caseId, ...caseValues })}`;
    else {
      const revision = checkRevision ? sql`and version = ${c[CASE_REVISION]}` : sql``;
      const [updated] = await sql`update cases set ${sql(caseValues)} where id = ${caseId} ${revision} returning id`;
      if (!updated && checkRevision) throw Object.assign(new Error("The case changed. Reload it and try again."), { code: "CASE_CHANGED" });
      if (!updated) throw new Error("Case no longer exists");
    }
    if (!prev || !unchanged(prev.ownershipDocument, c.ownershipDocument)) await writeFiles(sql, { case_id: c.id }, { ownershipDocument: ownership ?? [] }, now);

    // ---- issues (rewritten only when they changed)
    if (!prev || !unchanged(prev.issues, c.issues) || !unchanged(prev.issue, c.issue)) {
      const haveIssues = await sql`select id, from_step, issue_type, details, status, reported_by, reported_at, resolved_at, resolved_by, from_label from issues where case_id = ${c.id} order by reported_at, id`;
      const issueKey = (i) => [i.fromStep, i.type, i.description, i.open ? "open" : "resolved", i.reportedBy, iso(i.reportedAt), i.resolvedAt ? iso(i.resolvedAt) : null, i.resolvedBy ?? "", i.fromLabel ?? ""].join("|");
      const haveKey = (i) => [i.from_step, i.issue_type, i.details, i.status, i.reported_by, iso(i.reported_at), iso(i.resolved_at), i.resolved_by, i.from_label].join("|");
      const haveFiles = haveIssues.length ? await sql`select issue_id, path, name, mime_type from attachments where issue_id in ${sql(haveIssues.map((i) => i.id))} order by issue_id, position` : [];
      const filesKey = (list) => (list ?? []).map((f) => `${f.url ?? f.path}|${f.name}|${f.type ?? f.mime_type ?? ""}`).join(",");
      const haveIssueKeys = haveIssues.map((i) => haveKey(i) + "#" + filesKey(haveFiles.filter((f) => f.issue_id === i.id)));
      const wantIssueKeys = issueRows.map((i) => issueKey(i) + "#" + filesKey(i.files));
      if (!same(haveIssueKeys, wantIssueKeys)) {
        if (haveIssues.length) await sql`delete from issues where case_id = ${c.id}`;
        for (const i of issueRows) {
          const [{ id }] = await sql`insert into issues ${sql({ case_id: c.id, from_step: i.fromStep, issue_type: i.type, details: i.description, status: i.open ? "open" : "resolved", reported_by: i.reportedBy, reported_at: i.reportedAt, resolved_at: i.resolvedAt ?? null, resolved_by: i.resolvedBy ?? "", from_label: i.fromLabel ?? "" })} returning id`;
          if (i.files?.length) await writeFiles(sql, { case_id: c.id, issue_id: id }, { files: i.files }, i.reportedAt);
        }
      }
    }

    // ---- payment details log (append-only list)
    if (!prev || !unchanged(prev.paymentDetailsSent, c.paymentDetailsSent)) {
      const havePays = await sql`select sent_at, sent_by, channel, mobile, amount, message from payment_details_sent where case_id = ${c.id} order by sent_at, id`;
      const payKey = (p) => [iso(p.at ?? p.sent_at), p.by ?? p.sent_by, p.channel, p.mobile, Number(p.amount), p.message].join("|");
      if (!same(havePays.map(payKey), payRows.map(payKey))) {
        await sql`delete from payment_details_sent where case_id = ${c.id}`;
        if (payRows.length) await sql`insert into payment_details_sent ${sql(payRows.map((p) => ({ case_id: c.id, sent_at: p.at, sent_by: p.by, channel: p.channel, mobile: p.mobile, amount: p.amount, message: p.message })))}`;
      }
    }

    // ---- page visits
    const existing = await sql`select * from case_visits where case_id = ${c.id} order by step_key, attempt`;
    const byKey = new Map();
    for (const s of existing) (byKey.get(s.step_key) ?? byKey.set(s.step_key, []).get(s.step_key)).push(s);
    const openIssue = c.issue?.open ? c.issue : null;
    const sentBackAt = (key, after) => {
      const times = (issueRows.length ? issueRows : c.issue ? [c.issue] : []).filter((i) => i.fromStep === key && iso(i.reportedAt) >= after).map((i) => iso(i.reportedAt));
      return times.sort()[0] ?? null;
    };
    for (const key of new Set([...Object.keys(c.schedule ?? {}), ...Object.keys(c.steps ?? {})])) {
      if (!known(key)) continue;
      const issueTouches = c.issue?.fromStep === key && !unchanged(prev?.issue, c.issue);
      if (prev && !issueTouches && unchanged(prev.steps?.[key], c.steps?.[key]) && unchanged(prev.schedule?.[key], c.schedule?.[key])) continue;
      const list = byKey.get(key) ?? [];
      const sched = c.schedule?.[key];
      const sub = c.steps?.[key];
      const subAt = sub ? iso(sub.submittedAt) : null;
      const tsOf = (r) => r.extra?._db?.ts ?? iso(r.timestamp);
      let latest = list[list.length - 1];
      const schedTs = sched?.timestamp ?? null;
      // A submission belongs to the current visit unless it is older than it (a done step from an earlier
      // visit, or a hold saved before the case was sent back and returned).
      const belongs = !sched || !sub || (sub.status === "done" ? Boolean(sched.actualDate) : !(subAt && schedTs && subAt < iso(schedTs)));
      const visit = (n, timing, b = {}) => ({ case_id: c.id, step_key: key, attempt: n, ...timing, _book: b });
      const table = pageTable(key);
      const timing = (ts, planned, actual) => {
        const t = { timestamp: null, planned_date: null, actual_date: null };
        const b = {};
        if (fits(ts, { type: "timestamp with time zone" })) t.timestamp = ts; else { t.timestamp = subAt ?? now; if (ts !== undefined) b.ts = ts ?? null; }
        if (planned === null || planned === undefined) { if (planned === undefined) b.planned = undefined; }
        else if (fits(planned, { type: "timestamp with time zone" })) t.planned_date = planned; else b.planned = planned;
        if (actual === null || actual === undefined) { if (actual === undefined && sched) b.actual = undefined; }
        else if (fits(actual, { type: "timestamp with time zone" })) t.actual_date = actual; else b.actual = actual;
        // actual / planned before arrival (very old records): keep the arrival time exactly in book-keeping
        if (t.actual_date && t.actual_date < t.timestamp) { b.ts = b.ts ?? t.timestamp; t.timestamp = t.actual_date; }
        for (const k of Object.keys(b)) if (b[k] === undefined) delete b[k];
        return [t, b];
      };
      const writes = [];
      if (!sched) {
        // submission without a schedule entry
        if (!latest) {
          const [t, b] = timing(subAt, subAt, sub.status === "done" ? subAt : null);
          writes.push({ ...visit(1, t, { ...b, noSchedule: true }), sub: true });
        } else writes.push({ id: latest.id, row: latest, sub: true, keepTiming: true });
      } else {
        const [t, b] = timing(schedTs, sched.plannedDate, sched.actualDate);
        const isNewVisit = !latest || tsOf(latest) !== (b.ts ?? t.timestamp);
        if (isNewVisit) {
          let next = (latest?.attempt ?? 0) + 1;
          if (sub && !belongs && !list.some(hasSubmission)) {
            // the submission is from an earlier visit that is not stored yet
            const [ht, hb] = timing(subAt, subAt, sub.status === "done" ? subAt : null);
            writes.push({ ...visit(next, { ...ht, closed_at: sub.status === "done" ? null : sentBackAt(key, subAt) ?? (t.timestamp > subAt ? t.timestamp : null) }, { ...hb, noSchedule: true }), sub: true });
            next += 1;
          }
          if (latest && !latest.actual_date && !latest.closed_at) {
            const at = sentBackAt(key, iso(latest.timestamp)) ?? t.timestamp;
            await sql`update ${sql(table)} set closed_at = ${at > iso(latest.timestamp) ? at : iso(latest.timestamp)} where id = ${latest.id}`;
          }
          writes.push({ ...visit(next, t, b), sub: Boolean(sub && belongs) });
          if (sub && !belongs && list.some(hasSubmission)) {
            const prev = [...list].reverse().find(hasSubmission);
            writes.push({ id: prev.id, row: prev, sub: true, keepTiming: true });
          }
        } else {
          writes.push({ id: latest.id, row: latest, timing: t, book: b, sub: Boolean(sub && belongs) });
          if (sub && !belongs) {
            const prev = [...list].reverse().find((r) => r.id !== latest.id && hasSubmission(r));
            if (prev) writes.push({ id: prev.id, row: prev, sub: true, keepTiming: true });
            else {
              // first time saved: put the earlier visit before the current one
              await sql`update ${sql(table)} set attempt = attempt + 1 where id = ${latest.id}`;
              const [ht, hb] = timing(subAt, subAt, sub.status === "done" ? subAt : null);
              writes.push({ ...visit(latest.attempt, { ...ht, closed_at: sub.status === "done" ? null : sentBackAt(key, subAt) }, { ...hb, noSchedule: true }), sub: true });
            }
          }
        }
      }
      for (const w of writes) {
        // timing + book-keeping of this visit
        const prevBook = w.row?.extra?._db ?? {};
        const baseBook = w.keepTiming ? Object.fromEntries(Object.entries(prevBook).filter(([k]) => ["ts", "planned", "actual", "noSchedule"].includes(k))) : { ...(w._book ?? w.book ?? {}) };
        const r = w.row
          ? { id: w.id, ...(w.keepTiming ? {} : w.timing) }
          : { case_id: w.case_id, step_key: w.step_key, attempt: w.attempt, timestamp: w.timestamp, planned_date: w.planned_date, actual_date: w.actual_date, ...(w.closed_at ? { closed_at: w.closed_at } : {}) };
        const actual = w.keepTiming ? iso(w.row.actual_date) : r.actual_date ?? null;
        const book = { ...baseBook };
        const cols = { work_status: null, remark: null, hold_code: null, hold_reason: null, retry_date: null, submitted_by: null };
        let ex = {};
        let split;
        if (w.sub) {
          split = await splitStep(key, sub, meta, sql);
          ex = split.extra;
          const keep = (k, v) => { if (v !== undefined) ex[k] = v; };
          if (WORK_STATUS.includes(sub.workStatus)) cols.work_status = sub.workStatus; else keep("workStatus", sub.workStatus);
          if (fits(sub.remark, { type: "text" })) cols.remark = sub.remark; else keep("remark", sub.remark);
          if (fits(sub.retryDate, { type: "date" })) cols.retry_date = sub.retryDate; else keep("retryDate", sub.retryDate);
          if (fits(sub.submittedBy, { type: "text" })) cols.submitted_by = sub.submittedBy; else { book.sub = true; book.submittedBy = sub.submittedBy ?? null; }
          const onHold = !actual && holdable.has(key) && sub.status !== "done";
          if (onHold && fits(sub.holdReason, { type: "text" })) cols.hold_reason = sub.holdReason;
          else {
            if (onHold) { cols.hold_reason = "On hold"; book.autoHold = true; }
            keep("holdReason", sub.holdReason);
          }
          if (cols.hold_reason && HOLD_REASONS[sub.holdCode]) cols.hold_code = sub.holdCode; else keep("holdCode", sub.holdCode);
          const derived = actual ? "done" : "hold";
          if (sub.status !== derived) book.status = sub.status;
          if (subAt !== actual || sub.submittedAt !== subAt) book.submittedAt = sub.submittedAt ?? null;
        } else if (w.row && hasSubmission(w.row)) {
          continue; // a visit that keeps its earlier submission: only its timing was updated above
        }
        const extraOut = { ...ex, ...(empty(book) ? {} : { _db: book }) };
        const visitRow = { ...r, ...cols, extra: empty(extraOut) ? null : extraOut };
        delete visitRow.step_key;
        // The page's own fields are part of the same row; a visit without a submission leaves them as they are.
        let pageCols = {};
        if (w.sub) {
          const spec = STEP_DETAIL[key];
          const cols2 = Object.fromEntries([...spec.fields.map(([, col]) => [col, null]), ...detailExtraCols(spec)].concat(Object.entries(split.detail)));
          // The page's uploaded files: the links are saved in this page's own row.
          const fileCols = Object.fromEntries(stepFileKinds(spec).map((kind) => [fileCol(kind), split.files[kind] ?? []]));
          pageCols = { ...cols2, ...fileCols };
        }
        if (w.row) {
          const data = jsonb(sql, Object.fromEntries(Object.entries({ ...visitRow, ...pageCols }).filter(([k]) => k !== "id")), meta[table]);
          await sql`update ${sql(table)} set ${sql(data, Object.keys(data))} where id = ${w.id}`;
        } else {
          const data = jsonb(sql, { ...visitRow, ...pageCols }, meta[table]);
          await sql`insert into ${sql(table)} ${sql(data, Object.keys(data))}`;
        }
      }
      // sent back by an open issue: the visit ends
      if (openIssue?.fromStep === key) {
        const [cur] = await sql`select id, timestamp, actual_date, closed_at from ${sql(pageTable(key))} where case_id = ${c.id} order by attempt desc limit 1`;
        if (cur && !cur.actual_date && !cur.closed_at) {
          const at = iso(openIssue.reportedAt);
          await sql`update ${sql(pageTable(key))} set closed_at = ${at > iso(cur.timestamp) ? at : iso(cur.timestamp)} where id = ${cur.id}`;
        }
      }
    }
  });
}
// Detail columns outside the spec (document names, pricing, verified ticks) are reset to NULL on every write.
function detailExtraCols(spec) {
  if (spec.custom === "documentReceive") return [...DOCS.flatMap((d) => [`${d}_name`, `${d}_matched`, `${d}_status`]), ...PRICING.map(([, col]) => col)].map((c) => [c, null]);
  if (spec.custom === "nameCheck") return DOCS.map((d) => [`${d}_verified`, null]);
  return [];
}

export async function sqlRemoveCase(id) {
  // Visits, page rows, files, issues, payment log and assignment log go with it (ON DELETE CASCADE).
  await tx((sql) => sql`delete from cases where id = ${id}`);
}

// ===================================================================== leads
const LEAD_COLS = { id: "id", timestamp: "timestamp", updatedAt: "updated_at", status: "status", lostReason: "lost_reason", convertedCaseId: "converted_case_id", convertedAt: "converted_at", createdBy: "created_by", updatedBy: "updated_by", customerName: "customer_name", mobile: "mobile", village: "village", address: "address", bpScNumber: "bp_sc_number", source: "source", agent: "agent", monthlyBill: "monthly_bill", kwWanted: "kw_wanted", productCode: "product_code", paymentMode: "payment_mode", temperature: "temperature", nextFollowUp: "planned_date", outcome: "outcome", quotationReference: "quotation_reference", commission: "commission", branch: "branch", dealer: "dealer", liaisoning: "liaisoning", route: "route", dealAmount: "deal_amount", leadStage: "lead_stage" };
const LEAD_NUMERIC = new Set(["monthlyBill", "kwWanted", "commission", "dealAmount"]);
const LEAD_NEW = { email: "email", state: "state", latitude: "latitude", longitude: "longitude", locationAccuracy: "location_accuracy", locationCapturedAt: "location_captured_at", productInterested: "product_interested", connectionType: "connection_type", pricing: "pricing", visitBy: "visit_by", remark: "remark", brand: "brand" };
const LEAD_DOCS = { aadhaar: "doc_aadhaar", pan: "doc_pan", passbook: "doc_passbook", bill: "doc_bill", terracePhoto: "doc_terrace_photo" };
const LEAD_MASTERS = { branch: "branch", dealer: "dealer", liaisoning: "liaisoning", route: "route" };
// The live quotation of a lead (current revision) and its sent versions live in the quotation table.
const Q_LIVE = ["quotationStatus", "quotationCreatedAt", "quotationSentAt", "quotationSentBy", "quotationChannel", "quotationEntity", "quotationSystemType", "quotationDcrType", "quotationGridType", "quotationSubsidy", "quotationCentralSubsidy", "quotationStateSubsidy", "quotationPanelCount", "quotationPanelWp", "quotationPanelBrand", "quotationInverter", "quotationIncluded", "quotationMeter", "quotationPreparedBy", "quotationPreparedByRole", "quotationFiles", "quotationRevision", "quotationRevisionReason", "quotationValidityDays", "quotationNotes", "quotationTerms", "quotationProposal", "quotationRevisions"];
const LEAD_SPECIAL = ["documents", "followUps", "locationPhoto", "ownershipDocument"];

async function loadLeads(leadIds, sql = db()) {
  const meta = await columnMeta();
  const scoped = leadIds !== undefined;
  if (scoped && !leadIds.length) return [];
  const [leads, calls, quotes, files] = await Promise.all([
    sql`select to_jsonb(l) j from leads l ${scoped ? sql`where id in ${sql(leadIds)}` : sql``} order by id`,
    sql`select to_jsonb(t) j from call_tracker t ${scoped ? sql`where lead_id in ${sql(leadIds)}` : sql``} order by lead_id, timestamp, id`,
    sql`select to_jsonb(q) j from quotation q ${scoped ? sql`where lead_id in ${sql(leadIds)}` : sql``} order by lead_id, revision`,
    sql`select * from attachments where ${scoped ? sql`lead_id in ${sql(leadIds)}` : sql`lead_id is not null`} order by kind, position`,
  ]);
  const group = (rows) => {
    const m = new Map();
    for (const { j } of rows) (m.get(j.lead_id) ?? m.set(j.lead_id, []).get(j.lead_id)).push(j);
    return m;
  };
  const callsBy = group(calls);
  const quotesBy = group(quotes);
  const filesBy = new Map();
  for (const a of files) {
    const key = a.quotation_id ? `q${a.quotation_id}` : a.lead_id;
    if (!filesBy.has(key)) filesBy.set(key, {});
    (filesBy.get(key)[a.kind] ??= []).push(fileOut(a));
  }
  return leads.map(({ j: r }) => {
    const ex = { ...(r.extra ?? {}) };
    const book = ex._db ?? {};
    delete ex._db;
    const l = { ...ex };
    for (const [k, col] of Object.entries(LEAD_COLS)) {
      const v = r[col];
      if (v === null || v === undefined) {
        if (k === "convertedAt") continue;
        l[k] = k === "convertedCaseId" ? null : LEAD_NUMERIC.has(k) ? 0 : "";
        continue;
      }
      l[k] = k === "nextFollowUp" ? isoToLocal(v) : meta.leads[col]?.type === "timestamp with time zone" ? iso(v) : LEAD_NUMERIC.has(k) ? Number(v) : v;
    }
    const absent = new Set(book.absent ?? []);
    for (const [k, col] of Object.entries(LEAD_NEW)) if (!absent.has(k)) l[k] = fromCol(r[col], meta.leads[col]);
    l.documents = Object.fromEntries(Object.entries(LEAD_DOCS).map(([k, col]) => [k, Boolean(r[col])]));
    const lf = filesBy.get(r.id) ?? {};
    if (!absent.has("locationPhoto")) l.locationPhoto = lf.locationPhoto?.[0] ?? null;
    if (!absent.has("ownershipDocument")) l.ownershipDocument = lf.ownershipDocument ?? [];
    l.followUps = (callsBy.get(r.id) ?? []).map((f) => ({
      at: iso(f.timestamp),
      type: f.contact_type,
      outcome: f.response,
      nextFollowUp: f.next_follow_up ? isoToLocal(f.next_follow_up) : "",
      remark: f.remark,
      by: f.by_user,
      ...(f.visit_by ? { visitBy: f.visit_by } : {}),
      ...(f.office_code ? { officeCode: f.office_code, officeAddress: f.office_address ?? "" } : {}),
    }));
    // quotation
    const qs = quotesBy.get(r.id) ?? [];
    if (qs.length) {
      const cur = qs.find((q) => q.extra?.current) ?? qs[qs.length - 1];
      const live = { ...(cur.extra?.live ?? {}) };
      const qf = filesBy.get(`q${cur.id}`)?.quotationFiles;
      if (qf && !("quotationFiles" in live)) live.quotationFiles = qf;
      Object.assign(l, live);
      if (!absent.has("quotationRevisions")) l.quotationRevisions = qs.filter((q) => q.extra?.snapshot).map((q) => q.extra.snapshot);
    }
    for (const [k, v] of Object.entries(book.override ?? {})) l[k] = v;
    for (const k of absent) if (!(k in (book.override ?? {}))) delete l[k];
    return l;
  });
}

export async function sqlReadLeads(ids) {
  return loadLeads(ids);
}

export async function sqlGetLead(id) {
  return (await loadLeads([id]))[0] ?? null;
}

export async function nextRecordId(kind, sql = db()) {
  // The number is made by the database (function next_record_id, migration 20261211140000): nextval() is atomic, so users saving
  // at the same moment always get different numbers; a number already used by an imported row is skipped there.
  const [{ id }] = await sql`select public.next_record_id(${kind}) id`;
  return id;
}

export async function sqlFindOpenLeadByMobile(mobile) {
  const [row] = await db()`select id from leads where status = 'open'
    and regexp_replace(mobile, '[^0-9]', '', 'g') = ${mobile.replace(/\D/g, "")} limit 1`;
  return row;
}

const num0 = (v) => Math.max(0, Number(v) || 0);
const int0 = (v) => Math.max(0, Math.round(Number(v) || 0));
const textOf = (v) => (v === undefined || v === null ? "" : String(v));

export async function sqlSaveLead(l, transaction, { insert = false } = {}) {
  const meta = await columnMeta();
  const now = new Date().toISOString();
  const prev = insert ? null : (await loadLeads([l.id], transaction))[0] ?? null;
  const unchanged = (keys) => prev && keys.every((k) => same(canonical(prev[k]), canonical(l[k])));
  await (transaction ? (run) => run(transaction) : tx)(async (sql) => {
    const lm = meta.leads;
    const row = { id: l.id };
    const book = { absent: [], override: {} };
    const extra = {};
    for (const [k, col] of Object.entries(LEAD_COLS)) {
      if (k === "id") continue;
      const v = l[k];
      if (k === "nextFollowUp") {
        if (typeof v === "string" && LOCAL_RE.test(v)) row[col] = localToIso(v);
        else { row[col] = null; if (v !== "" && v !== undefined && v !== null) book.override[k] = v; }
        continue;
      }
      if (fits(v, lm[col]) || (v === "" && !lm[col].nullable && !Object.keys(LEAD_MASTERS).includes(k)) || (typeof v === "number" && LEAD_NUMERIC.has(k) && v === 0)) row[col] = v;
      else if (v === undefined || v === null || v === "") row[col] = lm[col].nullable ? null : LEAD_NUMERIC.has(k) ? 0 : "";
      else book.override[k] = v;
    }
    if (!row.timestamp) row.timestamp = now;
    for (const [k, col] of Object.entries(LEAD_NEW)) {
      const v = l[k];
      if (!(k in l)) book.absent.push(k);
      else if (fits(v, lm[col]) && !(k === "state" && !["Chhattisgarh", "Odisha"].includes(v))) row[col] = v;
      else book.override[k] = v;
    }
    for (const [k, col] of Object.entries(LEAD_DOCS)) row[col] = Boolean(l.documents?.[k]);
    if (!isObj(l.documents) || !same(Object.keys(l.documents).sort(), Object.keys(LEAD_DOCS).sort()) || Object.values(l.documents).some((v) => typeof v !== "boolean")) book.override.documents = l.documents;
    for (const [k, type] of Object.entries(LEAD_MASTERS)) if (row[k]) await ensureMaster(sql, type, row[k]);
    // first contact (reporting)
    const fus = Array.isArray(l.followUps) ? l.followUps : [];
    row.actual_date = fus.length && fits(fus[0].at, { type: "timestamp with time zone" }) ? fus[0].at : null;
    // files
    let photo = [];
    if (!("locationPhoto" in l)) book.absent.push("locationPhoto");
    else if (fileFits(l.locationPhoto)) photo = [l.locationPhoto];
    else if (l.locationPhoto !== null) book.override.locationPhoto = l.locationPhoto;
    let ownership = [];
    if (!("ownershipDocument" in l)) book.absent.push("ownershipDocument");
    else if (filesFit(l.ownershipDocument)) ownership = l.ownershipDocument;
    else if (!(Array.isArray(l.ownershipDocument) && l.ownershipDocument.length === 0)) book.override.ownershipDocument = l.ownershipDocument;
    // follow-ups: rows when every entry fits, otherwise kept exactly in book-keeping too
    const fuFits = (f) => isObj(f) && Object.keys(f).every((k) => ["at", "type", "outcome", "nextFollowUp", "remark", "by", "visitBy", "officeCode", "officeAddress"].includes(k)) &&
      fits(f.at, { type: "timestamp with time zone" }) && ["type", "outcome", "remark", "by"].every((k) => typeof f[k] === "string") &&
      (f.nextFollowUp === "" || LOCAL_RE.test(f.nextFollowUp ?? "")) && (f.visitBy === undefined || fits(f.visitBy, { type: "text" })) &&
      ["officeCode", "officeAddress"].every((k) => f[k] === undefined || fits(f[k], { type: "text" }));
    if (!("followUps" in l)) book.absent.push("followUps");
    else if (!(Array.isArray(l.followUps) && l.followUps.every(fuFits))) book.override.followUps = l.followUps;
    // quotation
    const revisions = Array.isArray(l.quotationRevisions) ? l.quotationRevisions : [];
    const hasQ = Boolean(l.quotationStatus) || revisions.length > 0;
    for (const k of Q_LIVE) if (!(k in l)) book.absent.push(k);
    for (const [k, v] of Object.entries(l)) {
      if (k in LEAD_COLS || k in LEAD_NEW || LEAD_SPECIAL.includes(k)) continue;
      if (hasQ && Q_LIVE.includes(k)) continue;
      extra[k] = v;
    }
    if (empty(book.override)) delete book.override;
    if (!book.absent.length) delete book.absent;
    row.extra = { ...extra, ...(empty(book) ? {} : { _db: book }) };
    if (empty(row.extra)) row.extra = null;
    const { id: leadId, ...leadValues } = jsonb(sql, row, lm);
    if (insert) await sql`insert into leads ${sql({ id: leadId, ...leadValues })}`;
    else {
      const [updated] = await sql`update leads set ${sql(leadValues)}
        where id = ${leadId} and status <> 'converted' returning id`;
      if (!updated) throw new Error("Lead was converted or removed before this edit could be saved");
    }
    if (!unchanged(["locationPhoto", "ownershipDocument"])) await writeFiles(sql, { lead_id: l.id }, { locationPhoto: photo, ownershipDocument: ownership }, now);

    // lead tracker
    const fuRows = fus.filter(fuFits).length === fus.length ? fus : [];
    if (!unchanged(["followUps", "timestamp"])) {
    const have = await sql`select timestamp, contact_type, response, next_follow_up, visit_by, remark, by_user, office_code from call_tracker where lead_id = ${l.id} order by timestamp, id`;
    const fk = (f) => [iso(f.at ?? f.timestamp), f.type ?? f.contact_type, f.outcome ?? f.response, f.nextFollowUp !== undefined ? (f.nextFollowUp ? localToIso(f.nextFollowUp) : null) : iso(f.next_follow_up), f.visitBy ?? f.visit_by ?? "", f.remark, f.by ?? f.by_user, f.officeCode ?? f.office_code ?? ""].join("|");
    if (!same(have.map(fk), fuRows.map(fk))) {
      await sql`delete from call_tracker where lead_id = ${l.id}`;
      let due = row.timestamp;
      const rows = fuRows.map((f) => {
        const r = { lead_id: l.id, timestamp: f.at, planned_date: due, actual_date: f.at, contact_type: f.type, response: f.outcome, next_follow_up: f.nextFollowUp ? localToIso(f.nextFollowUp) : null, visit_by: f.visitBy ?? "", remark: f.remark, by_user: f.by, office_code: f.officeCode ?? "", office_address: f.officeAddress ?? "" };
        due = r.next_follow_up;
        return r;
      });
      if (rows.length) await sql`insert into call_tracker ${sql(rows)}`;
    }
    }

    // quotation versions (only when the quotation changed)
    if (unchanged([...Q_LIVE, "quotationReference", "kwWanted", "dealAmount", "paymentMode", "productCode", "timestamp"])) return;
    const wanted = new Map();
    if (hasQ) {
      for (const s of revisions) {
        const rev = int0(s?.revision);
        wanted.set(rev, { ...(wanted.get(rev) ?? {}), snapshot: s });
      }
      const cur = int0(l.quotationRevision);
      const live = Object.fromEntries(Q_LIVE.filter((k) => k in l && k !== "quotationRevisions").map((k) => [k, l[k]]));
      let liveFiles = [];
      if (filesFit(live.quotationFiles)) { liveFiles = live.quotationFiles; delete live.quotationFiles; }
      wanted.set(cur, { ...(wanted.get(cur) ?? {}), live, liveFiles, current: true });
    }
    const haveQ = await sql`select id, revision, extra from quotation where lead_id = ${l.id}`;
    for (const q of haveQ) if (!wanted.has(q.revision)) await sql`delete from quotation where id = ${q.id}`;
    for (const [rev, w] of wanted) {
      const src = w.current ? {
        status: w.live.quotationStatus, createdAt: w.live.quotationCreatedAt, sentAt: w.live.quotationSentAt, sentBy: w.live.quotationSentBy, channel: w.live.quotationChannel,
        entity: w.live.quotationEntity, systemType: w.live.quotationSystemType, dcrType: w.live.quotationDcrType, gridType: w.live.quotationGridType, subsidy: w.live.quotationSubsidy,
        centralSubsidy: w.live.quotationCentralSubsidy, stateSubsidy: w.live.quotationStateSubsidy, panelCount: w.live.quotationPanelCount, panelWp: w.live.quotationPanelWp,
        panelBrand: w.live.quotationPanelBrand, inverter: w.live.quotationInverter, included: w.live.quotationIncluded, meter: w.live.quotationMeter, preparedBy: w.live.quotationPreparedBy,
        preparedByRole: w.live.quotationPreparedByRole, revisionReason: w.live.quotationRevisionReason, validityDays: w.live.quotationValidityDays, notes: w.live.quotationNotes,
        terms: w.live.quotationTerms, proposal: w.live.quotationProposal, reference: l.quotationReference, kwWanted: l.kwWanted, price: l.dealAmount, paymentMode: l.paymentMode, productCode: l.productCode,
      } : w.snapshot;
      const status = src.status === "sent" ? "sent" : "draft";
      const created = fits(src.createdAt, { type: "timestamp with time zone" }) ? src.createdAt : row.timestamp;
      const sent = fits(src.sentAt, { type: "timestamp with time zone" }) ? src.sentAt : status === "sent" ? created : null;
      const reference = textOf(src.reference ?? l.quotationReference);
      // R1 / R2 count from where this quotation series started (a new quotation for another kW starts at the original again).
      const revNo = w.current ? Math.max(0, rev - (Number(l.quotationSeriesStart) || 0)) : rev;
      const q = {
        lead_id: l.id, revision: rev, timestamp: created, actual_date: sent, status, reference, number: textOf(src.number) || (revNo > 0 ? `${reference}/R${revNo}` : reference),
        revision_reason: textOf(src.revisionReason), sent_by: src.sentBy ? String(src.sentBy) : null, channel: textOf(src.channel), entity: textOf(src.entity), system_type: textOf(src.systemType),
        dcr_type: textOf(src.dcrType), grid_type: textOf(src.gridType), kw_wanted: num0(src.kwWanted), price: num0(src.price), subsidy: num0(src.subsidy), central_subsidy: num0(src.centralSubsidy),
        state_subsidy: num0(src.stateSubsidy), panel_count: int0(src.panelCount), panel_wp: int0(src.panelWp), panel_brand: textOf(src.panelBrand), inverter: textOf(src.inverter), meter: textOf(src.meter),
        included: textOf(src.included), prepared_by: textOf(src.preparedBy), prepared_by_role: textOf(src.preparedByRole), payment_mode: textOf(src.paymentMode), product_code: textOf(src.productCode),
        validity_days: Math.max(1, int0(src.validityDays) || 15), notes: textOf(src.notes), terms: textOf(src.terms), proposal: isObj(src.proposal) ? src.proposal : null,
        extra: { ...(w.current ? { current: true, live: w.live } : {}), ...(w.snapshot ? { snapshot: w.snapshot } : {}) },
      };
      for (const k of ["kw_wanted", "price", "subsidy", "central_subsidy", "state_subsidy"]) q[k] = Number(q[k].toFixed(2));
      const existingQ = haveQ.find((x) => x.revision === rev);
      let qid = existingQ?.id;
      if (existingQ) {
        const data = jsonb(sql, Object.fromEntries(Object.entries(q).filter(([k]) => k !== "lead_id" && k !== "revision")), meta.quotation);
        await sql`update quotation set ${sql(data, Object.keys(data))} where id = ${qid}`;
      } else {
        [{ id: qid }] = await sql`insert into quotation ${sql(jsonb(sql, q, meta.quotation))} returning id`;
      }
      await writeFiles(sql, { lead_id: l.id, quotation_id: qid }, { quotationFiles: w.current ? w.liveFiles ?? [] : [] }, created);
    }
  });
}

export async function sqlRemoveLead(id) {
  await tx((sql) => sql`delete from leads where id = ${id}`);
}

// ===================================================================== users
const userFromRow = (r) => ({
  id: r.id,
  username: r.username,
  name: r.name,
  mobileNumber: r.mobile_number ?? "",
  email: r.email ?? "",
  role: r.role,
  active: r.active,
  pages: Array.isArray(r.pages) ? r.pages : null, // custom page access; null = role default
  officeOnly: r.office_only || undefined, // may use the system only from an office network
  passwordHash: r.password_hash,
  createdAt: iso(r.created_at),
});

export async function sqlReadUsers() {
  return (await db()`select * from users order by id`).map(userFromRow);
}

export async function sqlSaveUser(u, { insert = false } = {}) {
  const row = { id: u.id, username: u.username, name: u.name ?? "", mobile_number: u.mobileNumber ?? "", email: u.email ?? "", role: u.role, active: Boolean(u.active), pages: Array.isArray(u.pages) ? u.pages : null, office_only: Boolean(u.officeOnly), password_hash: u.passwordHash, created_at: u.createdAt ?? new Date().toISOString() };
  await tx((sql) =>
    insert ? sql`insert into users ${sql(jsonb(sql, row, { pages: { type: "jsonb" } }))}`
      : upsert(sql, "users", row, ["id"])
  );
}

export async function sqlRemoveUser(id) {
  await tx((sql) => sql`delete from users where id = ${id}`);
}

// ===================================================================== masters
// One row per value (type, value, sort_order, active). A value removed in Settings is set inactive instead of
// deleted, because rows may still point to it. "_seeded" rows mark that the starting values were loaded.
const SEEDED = "_seeded";

export async function sqlReadMasters() {
  const rows = await db()`select type, value from masters where active order by type, sort_order, id`;
  if (!rows.length) return null;
  const out = {};
  for (const r of rows) {
    if (r.type === SEEDED) {
      if (r.value !== "1") (out._seeded ??= []).push(r.value);
      continue;
    }
    (out[r.type] ??= []).push(r.value);
  }
  return out;
}

export async function sqlWriteMasters(masters) {
  await tx(async (sql) => {
    const byKey = new Map([[`${SEEDED}\u00001`, { type: SEEDED, value: "1", sort_order: 0, active: true }]]);
    for (const [type, values] of Object.entries(masters)) {
      values.forEach((value, i) => {
        const k = `${type}\u0000${value}`;
        if (!byKey.has(k)) byKey.set(k, { type, value, sort_order: type === SEEDED ? 0 : i, active: true });
      });
    }
    const rows = [...byKey.values()];
    await sql`insert into masters ${sql(rows)} on conflict (type, value) do update set sort_order = excluded.sort_order, active = true`;
    const keep = new Set(rows.map((r) => `${r.type}\u0000${r.value}`));
    const all = await sql`select id, type, value from masters where active`;
    const gone = all.filter((r) => !keep.has(`${r.type}\u0000${r.value}`)).map((r) => r.id);
    if (gone.length) await sql`update masters set active = false where id in ${sql(gone)}`;
  });
}

// ===================================================================== default assignees (per page)
export async function sqlReadAssigneeDefaults() {
  const rows = await db()`select page_slug, user_id from page_default_assignees order by page_slug, sort_order`;
  const out = {};
  for (const r of rows) (out[r.page_slug] ??= []).push(r.user_id);
  return out;
}

export async function sqlWriteAssigneeDefaults(slug, userIds) {
  await tx(async (sql) => {
    await sql`delete from page_default_assignees where page_slug = ${slug}`;
    const known = new Set((await sql`select id from users`).map((u) => u.id));
    const rows = userIds.filter((id) => known.has(id)).map((user_id, i) => ({ page_slug: slug, user_id, sort_order: i }));
    if (rows.length) await sql`insert into page_default_assignees ${sql(rows)}`;
  });
}

// ===================================================================== assignment log (assign_work)
const assignmentFromRow = (r) => ({
  id: r.id,
  recordType: r.record_type,
  recordId: r.record_type === "lead" ? r.lead_id ?? "" : r.case_id ?? "",
  customerName: r.customer_name ?? "",
  bpScNumber: r.bp_sc_number ?? "",
  page: r.page ?? "",
  pageLabel: r.page_label ?? "",
  action: r.action,
  kind: r.kind ?? "temporary",
  assignedToId: r.assigned_to_id ?? "",
  assignedToName: r.assigned_to_name ?? "",
  assignedById: r.assigned_by_id ?? "",
  assignedByName: r.assigned_by_name ?? "",
  assignedOn: r.assigned_on ?? "",
  assignedAt: r.assigned_at ? iso(r.assigned_at) : "",
  seenAt: r.seen_at ? iso(r.seen_at) : "",
});

const assignmentWithStatus = (r) => ({
  ...assignmentFromRow({ ...r, assigned_on: r.assigned_on_text }),
  status: r.current_status,
});

const ASSIGNMENT_FILTER_COLUMNS = { bp: "bp_sc_number", customer: "customer_name" };

export async function sqlLogAssignments(entries) {
  await tx(async (sql) => {
    const users = new Set((await sql`select id from users`).map((u) => u.id));
    const rows = entries.map((a) => ({
      id: a.id,
      record_type: a.recordType,
      lead_id: a.recordType === "lead" ? a.recordId : null,
      case_id: a.recordType === "case" ? a.recordId : null,
      customer_name: a.customerName ?? "",
      bp_sc_number: a.bpScNumber ?? "",
      page: a.page ?? "",
      page_label: a.pageLabel ?? "",
      action: a.action,
      kind: a.kind ?? "temporary",
      assigned_to_id: users.has(a.assignedToId) ? a.assignedToId : null,
      assigned_to_name: a.assignedToName ?? "",
      assigned_by_id: a.assignedById ?? "",
      assigned_by_name: a.assignedByName ?? "",
      assigned_on: DATE_RE.test(a.assignedOn ?? "") ? a.assignedOn : null,
      assigned_at: a.assignedAt || new Date().toISOString(),
      seen_at: a.seenAt || null,
    }));
    await sql`insert into assign_work ${sql(rows)}`;
  });
}

function assignmentStatusSource(sql, userId, all, defaults) {
  const visible = all ? sql`true` : sql`a.assigned_to_id = ${userId} and a.action = 'assigned'`;
  return sql`
    with latest_defaults as (
      select distinct on (page, assigned_to_id) id
      from assign_work
      where kind = 'permanent' ${all ? sql`` : sql`and assigned_to_id = ${userId}`}
      order by page, assigned_to_id, assigned_at desc, id desc
    ), visible as (
      select a.*,
        case
          when a.action = 'removed' then 'Removed'
          when a.kind = 'permanent' then
            case when def.id is not null and
              (${sql.json(defaults)}::jsonb -> coalesce(a.page, '')) ? coalesce(a.assigned_to_id, '')
              then 'Active' else 'Closed' end
          when to_char(a.assigned_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') =
            case when a.record_type = 'lead' then l.extra ->> 'assignedAt'
                 when a.page = 'site-survey' then c.extra ->> 'surveyAssignedAt'
                 when a.page = 'tariff-code-check' and c.extra ? 'tariffAssignedAt' then c.extra ->> 'tariffAssignedAt'
                 else c.extra ->> 'assignedAt' end
            then 'Active'
          else 'Closed'
        end as current_status
      from assign_work a
      left join latest_defaults def on def.id = a.id
      left join leads l on l.id = a.lead_id and a.record_type = 'lead'
      left join cases c on c.id = a.case_id and a.record_type <> 'lead'
      where ${visible}
    )`;
}

export async function sqlReadVisibleAssignments(userId, all, defaults) {
  const sql = db();
  const rows = await sql`
    ${assignmentStatusSource(sql, userId, all, defaults)}
    select visible.*, to_char(assigned_on, 'YYYY-MM-DD') assigned_on_text
    from visible
    order by assigned_at desc, id`;
  return rows.map(assignmentWithStatus);
}

export async function sqlReadAssignmentPage(userId, all, defaults, query) {
  const sql = db();
  const tab = query.params.get("tab") === "history" ? sql`current_status <> 'Active'` : sql`current_status = 'Active'`;
  const search = query.query ? sql`(select lower(coalesce(string_agg(value, ' '), ''))
    from unnest(array[id, record_type, case when record_type = 'lead' then lead_id else case_id end,
      customer_name, bp_sc_number, page, page_label, action, coalesce(kind, 'temporary'), assigned_to_id, assigned_to_name,
      assigned_by_id, assigned_by_name, to_char(assigned_on, 'YYYY-MM-DD'), current_status,
      to_char(assigned_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      to_char(seen_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')]) as value
    where length(value) < 400 and not starts_with(value, '/api/files/'))` : sql`''`;
  const source = sql`select visible.*, ${search} search_text from visible where ${tab}`;
  const filters = sqlTableFilters(sql, query, ASSIGNMENT_FILTER_COLUMNS);
  const visible = assignmentStatusSource(sql, userId, all, defaults);

  if (query.optionsOnly) {
    const [key] = Object.keys(requestedFilterFields(query.params, ASSIGNMENT_FILTER_COLUMNS));
    if (!key) return { filterOptions: {} };
    const rows = await sql`${visible}
      select ${sql(ASSIGNMENT_FILTER_COLUMNS[key])} value from (${source}) scoped where true ${filters}
      order by assigned_at desc, id limit ${query.pageSize}`;
    return { filterOptions: tableFilterOptions(rows, { [key]: (row) => row.value }) };
  }

  const [result] = await sql`${visible},
    filtered as materialized (select * from (${source}) scoped where true ${filters}),
    totals as (
      select count(*)::int total,
        least(${query.page}::numeric, greatest(1, ceil(count(*)::numeric / ${query.pageSize}::int)))::int page
      from filtered
    ), page_rows as (
      select filtered.*, to_char(assigned_on, 'YYYY-MM-DD') assigned_on_text from filtered
      order by assigned_at desc, id limit ${query.pageSize}
      offset (select (page::bigint - 1) * ${query.pageSize} from totals)
    ), counts as (
      select count(*) filter (where current_status = 'Active')::int active,
        count(*) filter (where current_status <> 'Active')::int history,
        count(*) filter (where assigned_to_id = ${userId} and action = 'assigned' and seen_at is null)::int unseen
      from visible
    )
    select totals.*, counts.*,
      (select coalesce(jsonb_agg(to_jsonb(p) - 'search_text' - 'assigned_on' order by assigned_at desc, id), '[]'::jsonb)
        from page_rows p) rows
    from totals cross join counts`;
  return {
    rows: result.rows.map(assignmentWithStatus), total: result.total, page: result.page,
    pageSize: query.pageSize, pages: Math.max(1, Math.ceil(result.total / query.pageSize)),
    counts: { active: result.active, history: result.history }, unseen: result.unseen,
  };
}

export async function sqlCountActiveAssignments(userId, all, defaults) {
  const sql = db();
  const [row] = await sql`
    ${assignmentStatusSource(sql, userId, all, defaults)}
    select count(*)::int active from visible where current_status = 'Active'`;
  return row.active;
}

export async function sqlReadMineAssignments(userId) {
  const rows = await db()`
    select a.*, to_char(a.assigned_on, 'YYYY-MM-DD') assigned_on_text,
      (count(*) filter (where a.seen_at is null) over ())::int unseen
    from assign_work a
    where a.assigned_to_id = ${userId} and a.action = 'assigned'
    order by a.assigned_at desc
    limit 8`;
  return {
    rows: rows.map((r) => assignmentFromRow({ ...r, assigned_on: r.assigned_on_text })),
    unseen: rows[0]?.unseen ?? 0,
  };
}

export async function sqlMarkAssignmentsSeen(userId, at) {
  await tx((sql) => sql`update assign_work set seen_at = ${at} where assigned_to_id = ${userId} and seen_at is null`);
}

// ===================================================================== suggestion_data (Leads > Import, BP SC Number suggestions)
// rows: [{ bpScNumber, customerName, mobileNumber, village, sectionName, ph, cd, tpwodlArrear, wescoArrear }] already checked
// (lib/consumers.js), one per SCNO. Upsert on the SCNO; a row whose values did not change is not written. The optional
// columns (section, ph, cd, arrears) keep their saved value when the imported file has none for that row.
// Returns { inserted, updated, unchanged }.
export async function sqlUpsertConsumers(rows) {
  if (!rows.length) return { inserted: 0, updated: 0, unchanged: 0 };
  const data = rows.map((r) => ({
    bp_sc_number: r.bpScNumber, customer_name: r.customerName, mobile_number: r.mobileNumber ?? null, village: r.village,
    section_name: r.sectionName || null, ph: r.ph || null, cd: r.cd ?? null, tpwodl_arrear: r.tpwodlArrear ?? null, wesco_arrear: r.wescoArrear ?? null,
  }));
  const result = await db()`
    insert into suggestion_data (bp_sc_number, customer_name, mobile_number, village, section_name, ph, cd, tpwodl_arrear, wesco_arrear)
    select bp_sc_number, customer_name, mobile_number, village, section_name, ph, cd, tpwodl_arrear, wesco_arrear
    from jsonb_to_recordset(${db().json(data)}) as x(bp_sc_number text, customer_name text, mobile_number text, village text,
      section_name text, ph text, cd double precision, tpwodl_arrear double precision, wesco_arrear double precision)
    on conflict (bp_sc_number) do update
      set customer_name = excluded.customer_name, mobile_number = excluded.mobile_number, village = excluded.village,
        section_name = coalesce(excluded.section_name, suggestion_data.section_name),
        ph = coalesce(excluded.ph, suggestion_data.ph),
        cd = coalesce(excluded.cd, suggestion_data.cd),
        tpwodl_arrear = coalesce(excluded.tpwodl_arrear, suggestion_data.tpwodl_arrear),
        wesco_arrear = coalesce(excluded.wesco_arrear, suggestion_data.wesco_arrear)
      where (suggestion_data.customer_name, suggestion_data.mobile_number, suggestion_data.village, suggestion_data.section_name,
          suggestion_data.ph, suggestion_data.cd, suggestion_data.tpwodl_arrear, suggestion_data.wesco_arrear)
        is distinct from (excluded.customer_name, excluded.mobile_number, excluded.village,
          coalesce(excluded.section_name, suggestion_data.section_name), coalesce(excluded.ph, suggestion_data.ph),
          coalesce(excluded.cd, suggestion_data.cd), coalesce(excluded.tpwodl_arrear, suggestion_data.tpwodl_arrear),
          coalesce(excluded.wesco_arrear, suggestion_data.wesco_arrear))
    returning (xmax = 0) as inserted`;
  const inserted = result.filter((r) => r.inserted).length;
  return { inserted, updated: result.length - inserted, unchanged: rows.length - result.length };
}

// BP SC Numbers starting with the typed digits (uses the text_pattern_ops index).
export async function sqlSearchConsumers(prefix, limit = 8) {
  const like = `${prefix.replace(/[\\%_]/g, (c) => `\\${c}`)}%`; // typed \ % _ match themselves
  const rows = await db()`
    select bp_sc_number, customer_name, mobile_number, village, section_name, ph, cd, tpwodl_arrear, wesco_arrear from suggestion_data
    where bp_sc_number like ${like} order by bp_sc_number limit ${limit}`;
  return rows.map((r) => ({
    bpScNumber: r.bp_sc_number, customerName: r.customer_name, mobileNumber: r.mobile_number ?? "", village: r.village,
    sectionName: r.section_name ?? "", ph: r.ph ?? "", cd: r.cd ?? null, tpwodlArrear: r.tpwodl_arrear ?? null, wescoArrear: r.wesco_arrear ?? null,
  }));
}

export async function sqlCountConsumers() {
  const [{ n }] = await db()`select count(*)::int n from suggestion_data`;
  return n;
}

// ===================================================================== lead import (Leads > Import > Lead import)
// Last 10 digits of the mobile numbers (of the given list) that already belong to an OPEN lead: the same one-open-lead-per-mobile
// rule as Add lead, but also for +91 / 0 variants of the same number.
export async function sqlOpenLeadMobiles(last10) {
  if (!last10.length) return new Set();
  const rows = await db()`select distinct right(regexp_replace(mobile, '[^0-9]', '', 'g'), 10) m from leads
    where status = 'open' and right(regexp_replace(mobile, '[^0-9]', '', 'g'), 10) = any(${last10})`;
  return new Set(rows.map((r) => r.m));
}

// rows: leads already checked by cleanLeadRow (lib/leadImport.js). Each becomes an open lead at stage "new" (the Leads page's Open
// tab), made like Add lead makes it: created by / agent = the signed-in user, no assignment. The number comes from the database
// (next_record_id). `extra.leadImport` records which import made it. One transaction per call; the audit log gets one row per lead.
export async function sqlInsertImportedLeads(rows, { user, file, at }) {
  if (!rows.length) return 0;
  const data = rows.map((r) => ({
    ts: r.leadDate || at, name: r.customerName, mobile: r.mobile, email: r.email, address: r.address, village: r.village, state: r.state,
    bp: r.bpScNumber, source: r.source, temperature: r.temperature, kw: r.kwWanted, bill: r.monthlyBill, pi: r.productInterested,
    ct: r.connectionType, branch: r.branch, remark: r.remark,
  }));
  const extra = { leadImport: { at, by: user, file: file || "" } };
  const inserted = await tx((sql) => sql`
    insert into leads (id, timestamp, updated_at, status, lead_stage, customer_name, mobile, email, address, village, state, bp_sc_number,
                       source, agent, created_by, updated_by, temperature, kw_wanted, monthly_bill, product_interested, connection_type,
                       branch, remark, extra)
    select next_record_id('lead'), d.ts::timestamptz, ${at}::timestamptz, 'open', 'new', d.name, d.mobile, d.email, d.address, d.village,
           d.state, d.bp, d.source, ${user}, ${user}, ${user}, d.temperature, d.kw, d.bill, d.pi, d.ct, nullif(d.branch, ''), d.remark,
           ${sql.json(extra)}
    from jsonb_to_recordset(${sql.json(data)}) as d(ts text, name text, mobile text, email text, address text, village text, state text,
         bp text, source text, temperature text, kw numeric, bill numeric, pi text, ct text, branch text, remark text)
    returning id`);
  return inserted.length;
}
