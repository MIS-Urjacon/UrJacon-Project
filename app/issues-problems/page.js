"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FileImage, FileText, Inbox, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Button, DateCell, Pill, Toast } from "@/components/ui";
import Modal from "@/components/Modal";
import DropSelect from "@/components/Select";
import { FormActions, Label } from "@/components/steps/shared";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import * as T from "@/components/tableStyles";
import IssueReportForm from "@/components/steps/IssueReportForm";
import { ISSUE_KINDS, SAVED_TYPES, TECHNICAL_TYPE } from "@/lib/issues";
import { ALL_STEPS } from "@/lib/workflow";
import { FilterPanel, useTableFilters } from "@/components/TableFilters";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { DetailsButton, DetailsModal, DETAILS_W, detailsStyle } from "@/components/RowDetails";
import { useMe } from "@/lib/useMe";
import { STAGE_LABEL } from "@/lib/workflow";
import { STEP_PAGE } from "@/lib/access";
import IssueContext from "@/components/issues/IssueContext";
import IssueActions from "@/components/issues/IssueActions";
import FixDocument from "@/components/issues/FixDocument";
import FixDealDetails from "@/components/issues/FixDealDetails";
import IssueCategory from "@/components/issues/IssueCategory";
import LostDealsTable from "@/components/issues/LostDealsTable";
import { POPUP_WIDTH } from "@/lib/popup";

// Issues & Problems (PMSG Issues and Problems sheet): a customer problem is reported, assigned to a responsible
// person (Step 1, 8 working hours) and resolved (Step 2, 40 working hours). The case itself does not move.
const EMPTY = <span className="text-slate-300">—</span>;
const STEP_LABEL = { assign: "Assign responsible person", resolve: "Resolution" };
const td = T.TD;

const clip = (value) => (value ? <span className="block max-w-[260px] truncate" title={value}>{value}</span> : EMPTY);
const text = (value) => (value ? value : EMPTY);
// The page the case is on now = the page it is hidden from while the issue is open (it returns there when the issue is closed).
function casePage(r) {
  if (!r.caseId || !r.caseStage) return EMPTY;
  const slug = STEP_PAGE[r.caseStage];
  const label = STAGE_LABEL[r.caseStage] ?? r.caseStage;
  return slug
    ? <Link href={`/${slug}?q=${encodeURIComponent(r.caseId)}`} title={`Open ${label} for this case`} className="font-medium text-slate-700 hover:text-brand-dark hover:underline">{label}</Link>
    : label;
}
const issueNo = (id) => `P-${String(id).padStart(4, "0")}`;

// The case behind the issue, linked to the page it is on now (a step issue is at Document Receive until fixed).
function caseLink(r) {
  if (!r.caseId) return EMPTY;
  const slug = STEP_PAGE[r.caseStage];
  return slug
    ? <Link href={`/${slug}`} title={`Open ${STAGE_LABEL[r.caseStage]}`} className="font-medium text-brand-dark hover:underline">{r.caseId}</Link>
    : r.caseId;
}

function Files({ files }) {
  const list = Array.isArray(files) ? files.filter((f) => f?.url) : [];
  if (list.length === 0) return EMPTY;
  return (
    <span className="inline-flex gap-1 align-middle">
      {list.map((f) => (
        <a key={f.url} href={f.url} target="_blank" rel="noreferrer" title={f.name || "Open file"} aria-label={f.name ? `Open ${f.name}` : "Open file"}
          className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 transition-colors hover:border-brand">
          {f.url.endsWith(".pdf")
            ? <FileText size={14} className="text-slate-400" />
            : <FileImage size={14} className="text-slate-400" />}
        </a>
      ))}
    </span>
  );
}

// Columns shared by both tabs, then the ones that differ.
// Category: Deal lost (closed by Reject Deal) and Resolved come from the issue; Major / Minor are set by the person handling it.
const categoryPill = (r) => (r.dealLost ? <Pill color="red">Deal lost</Pill>
  : r.resolvedAt ? <Pill color="green">Resolved</Pill>
  : r.category === "Major" ? <Pill color="red">Major</Pill>
  : r.category === "Minor" ? <Pill color="amber">Minor</Pill> : EMPTY);
const BASE_COLS = [
  { label: "Reported on", cell: (r) => <DateCell value={r.reportedAt} /> },
  { label: "Issue no.", mono: true, cell: (r) => issueNo(r.id) },
  { label: "BP SC Number", mono: true, cell: (r) => text(r.bpScNumber) },
  { label: "Case", mono: true, cell: (r) => caseLink(r) },
  { label: "Case is at page", cell: (r) => casePage(r) },
  { label: "Page", cell: (r) => text(STAGE_LABEL[r.pageKey]) },
  { label: "Source", cell: (r) => (r.issueType === "Revert" ? <Pill color="amber">Revert</Pill> : r.issueType === "Fix deal" ? <Pill color="blue">Fix deal</Pill> : r.issueType === "Service Issue" ? <Pill color="amber">Service Issue</Pill> : r.issueType === "Technical Issue" ? <Pill color="amber">Technical Issue</Pill> : r.caseIssue ? <Pill color="blue">Page issue</Pill> : <Pill color="gray">Customer issue</Pill>) },
  { label: "Category", cell: (r) => categoryPill(r) },
  { label: "Reverted from", cell: (r) => text(STAGE_LABEL[r.revertFrom]) },
  { label: "Reverted to", cell: (r) => text(STAGE_LABEL[r.revertTo]) },
  { label: "Issue", cell: (r) => clip(r.issue) },
  { label: "Remarks", cell: (r) => clip(r.remarks) },
  { label: "Attachment", cell: (r) => <Files files={r.files} /> },
  { label: "Bank", cell: (r) => text(r.bank) },
  { label: "Branch", cell: (r) => text(r.branch) },
  { label: "Dealer", cell: (r) => text(r.dealer) },
  { label: "Reported by", cell: (r) => text(r.reportedBy) },
  { label: "Responsible person", cell: (r) => text(r.responsiblePerson) },
  { label: "Working remark", cell: (r) => clip(r.workingRemark) },
  { label: "Assigned on", cell: (r) => <DateCell value={r.assignedAt} /> },
];
const PENDING_COLS = [{ label: "Waiting at", cell: (r) => (r.issueType === "Revert" ? `Case reaching ${STAGE_LABEL[r.revertFrom] ?? "the page"} again` : STEP_LABEL[r.step]) }];

// Assigned To: the responsible person once assigned, otherwise the page's default assignee. Assignment: how it was given.
const shortDay = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "");
const assignedToCol = (defaults) => ({
  label: "Assigned To",
  cell: (r) => (r.responsiblePerson
    ? <span className="font-medium text-slate-800">{r.responsiblePerson}</span>
    : defaults ? <span className="text-slate-500" title="Default assignee">{defaults}</span> : EMPTY),
});
const assignmentCol = (defaults) => ({
  label: "Assignment",
  cell: (r) => (r.responsiblePerson
    ? <span className="whitespace-nowrap text-slate-600">{r.assignedBy ? `By ${r.assignedBy}` : "Assigned"}{r.assignedAt && <span className="tabular-nums text-slate-400">, {shortDay(r.assignedAt)}</span>}</span>
    : defaults ? <span className="text-slate-500">Default assignee</span> : EMPTY),
});
const HISTORY_COLS = [
  { label: "Assign planned", cell: (r) => <DateCell value={r.assignPlannedAt} /> },
  { label: "Resolution remark", cell: (r) => clip(r.resolutionRemark) },
  { label: "Resolved by", cell: (r) => text(r.resolvedBy) },
  { label: "Resolution planned", cell: (r) => <DateCell value={r.resolvePlannedAt} /> },
];

// BP SC Number with suggestions: after 3 digits it lists this system's cases, then the imported consumer data.
// Picking one fills the number, customer, branch and dealer (still editable). Any number can still be typed.
function BpScSuggest({ value, onChange, onPick, onBlur }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const q = String(value ?? "").replace(/\D/g, "");
  useEffect(() => {
    if (q.length < 3) { setList([]); return undefined; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/issue-tracker?suggest=${encodeURIComponent(q)}`, { cache: "no-store", signal: controller.signal });
        const found = r.ok ? await r.json() : [];
        setList(Array.isArray(found) ? found : []);
        setActive(Array.isArray(found) ? found.findIndex((c) => c.bpScNumber === q) : -1);
      } catch (error) {
        if (error.name !== "AbortError") setList([]);
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);
  const shown = open && list.length > 0;
  const pick = (c) => { onPick(c); setOpen(false); };
  function keys(event) {
    if (!shown) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(list.length - 1, i + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (event.key === "Enter") { event.preventDefault(); pick(list[active >= 0 ? active : 0]); }
    else if (event.key === "Escape") setOpen(false);
  }
  return (
    <div className="relative">
      <input className="field font-mono" inputMode="numeric" autoComplete="off" role="combobox" aria-expanded={shown} value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); onBlur?.(); }} onKeyDown={keys} placeholder="Consumer number" required />
      {shown && (
        <ul role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {list.map((c, i) => (
            <li key={c.bpScNumber} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(c); }} onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3 py-2 text-sm ${i === active ? "bg-brand-50" : ""}`}>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-slate-800">{c.bpScNumber}</span>
                {c.caseId && <span className="font-mono text-xs text-slate-400">{c.caseId}</span>}
              </div>
              <div className="truncate text-xs text-slate-500">{[c.customerName, c.village].filter(Boolean).join(" · ")}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Report Type "Issue": the same popup as the step pages (IssueReportForm), for the case of the typed BP SC Number.
// Report Type "Technical Issue": the same fields without the Issue Type; it is only tracked here.
// Report Type "Revert": the case goes back to an earlier page of its path (data from there on is deleted, see lib/revert.js).
function ReportForm({ initialBp = "", canRestore = false, onSubmit, onCaseIssue, onRevert, onConfirm, onCancel }) {
  const [bpScNumber, setBpScNumber] = useState(initialBp); // filled when opened from a Lost Deals row
  const [reportType, setReportType] = useState("Issue");
  const [reason, setReason] = useState("");
  const [revert, setRevert] = useState(null); // answer of GET /api/issue-tracker/revert?bp=
  const [toStep, setToStep] = useState("");
  const [found, setFound] = useState(null); // the case of the BP SC Number
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const clean = (v) => String(v ?? "").trim().replace(/\.0$/, "");

  async function lookup(value = bpScNumber, type = reportType) {
    const bp = clean(value);
    if (type === "Revert") loadRevert(bp);
    if (bp.length < 6) return setFound(null);
    const res = await fetch(`/api/issue-tracker?bp=${encodeURIComponent(bp)}`, { cache: "no-store" });
    setFound(res.ok ? await res.json() : null);
  }

  async function loadRevert(bp = clean(bpScNumber)) {
    setToStep("");
    if (bp.length < 6) return setRevert(null);
    const res = await fetch(`/api/issue-tracker/revert?bp=${encodeURIComponent(bp)}`, { cache: "no-store" });
    setRevert(res.ok ? await res.json() : null);
  }

  const current = found && found.bpScNumber === clean(bpScNumber) ? found : null;
  const lost = current?.stage === "lostDeal";
  useEffect(() => { const timer = setTimeout(() => { if (initialBp) lookup(initialBp); }, 0); return () => clearTimeout(timer); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Why the chosen Issue Type cannot be sent. Fix deal needs a case; the page types also need it to be past Document Verification.
  function check(type) {
    if (!/^\d{6,15}$/.test(clean(bpScNumber))) return "Enter the BP SC Number";
    if (type === "Service Issue" || type === TECHNICAL_TYPE) return null;
    if (!current) return "Enter the BP SC Number of a case in the system";
    if (!type || type === "Fix deal") return null;
    if (lost && !canRestore) return "Only admin, management and the default assignee can report this issue type for a lost deal.";
    const at = lost ? current.lostFrom : current.stage; // a lost deal is first restored to the page it was rejected from
    return ["documentReceive", "nameCheck"].includes(at) || !ALL_STEPS.includes(at)
      ? `This case ${lost ? "was rejected from" : "is at"} ${STAGE_LABEL[at] ?? (at || "an unknown page")}; this issue type can only be reported after Document Verification.`
      : null;
  }

  const sendIssue = ({ type, description, files }) => (SAVED_TYPES.includes(type)
    ? onSubmit({ bpScNumber: clean(bpScNumber), customerName: current?.customerName ?? "", issueType: type, issue: description, files })
    : onCaseIssue(current.caseId, { type, description, files }, lost));

  async function submitRevert(e) {
    e.preventDefault();
    setError("");
    if (!revert?.canRevert) return setError(revert?.block || "Enter the BP SC Number of the case to revert");
    if (!toStep) return setError("Select the page to revert the case to");
    const ok = await onConfirm(`Case ${revert.caseId} goes back from ${revert.stageLabel} to ${revert.targets.find((t) => t.step === toStep)?.label}. The data of the pages from there on is deleted and entered again, step by step.`);
    if (!ok) return;
    setSaving(true);
    const message = await onRevert({ bpScNumber, toStep, reason });
    setSaving(false);
    if (message) setError(message);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label required>Report Type</Label>
          <DropSelect className="field" value={reportType} onChange={(e) => { setReportType(e.target.value); setError(""); if (e.target.value === "Revert") loadRevert(); }}>
            <option value="Issue">Issue</option>
            <option value="Revert">Revert</option>
            <option value={TECHNICAL_TYPE}>{TECHNICAL_TYPE}</option>
          </DropSelect>
        </label>
        <label className="block">
          <Label required>BP SC Number</Label>
          <BpScSuggest value={bpScNumber} onChange={setBpScNumber} onBlur={() => lookup()}
            onPick={(c) => { setBpScNumber(c.bpScNumber); lookup(c.bpScNumber); }} />
          <span className="mt-1 block text-xs text-slate-400">{current ? `Case ${current.caseId} found` : "Type 3 digits to pick from the system"}</span>
        </label>
      </div>

      {reportType !== "Revert" ? (
        <IssueReportForm key={reportType} row={current} stepKey={current?.stage} allowTrackerTypes fixedType={reportType === TECHNICAL_TYPE ? TECHNICAL_TYPE : ""} check={check}
          notice={lost ? `This deal leaves Lost Deals and the case moves to Document Receive. After it is fixed and verified, it returns to ${current.lostFromLabel}.` : undefined}
          onSubmit={sendIssue} onCancel={onCancel} />
      ) : (
        <form onSubmit={submitRevert} className="space-y-5">
          {!revert ? (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">Enter the BP SC Number of the case to revert; its pages are listed here.</p>
          ) : !revert.found ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">No case found for this BP SC Number.</p>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="text-sm text-slate-700">Case <b className="font-mono">{revert.caseId}</b> · {revert.customerName} · now at <b>{revert.stageLabel}</b></div>
              {revert.lost && !revert.block && <p className="text-sm text-amber-800">This deal leaves Lost Deals. It was rejected from <b>{revert.lostFromLabel}</b>; choose an earlier page. To put it back on that same page use Undo.</p>}
              {revert.block ? <p className="text-sm font-medium text-rose-600">{revert.block}</p> : (
                <label className="block">
                  <Label required>Revert to page</Label>
                  <DropSelect className="field" variant="dropdown" required value={toStep} onChange={(e) => setToStep(e.target.value)}>
                    <option value="">Select the page</option>
                    {revert.targets.map((t) => <option key={t.step} value={t.step}>{t.label}</option>)}
                  </DropSelect>
                  <span className="mt-1 block text-xs text-slate-500">The data of that page and of the pages after it is deleted; the case then goes forward step by step again.</span>
                </label>
              )}
            </div>
          )}
          <label className="block">
            <Label required>Reason for the revert</Label>
            <textarea className="field min-h-[88px] py-2" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is the case sent back" required />
          </label>
          <FormActions onCancel={onCancel} saving={saving} error={error} submitLabel="Revert case" />
        </form>
      )}
    </div>
  );
}

function UpdateForm({ row, staff, canReject, onRejected, onIssueRejected, onSubmit, onCancel }) {
  const assigning = row.step === "assign";
  const [person, setPerson] = useState(row.responsiblePerson);
  const [category, setCategory] = useState(row.category ?? ""); // saved with the submit below, not on click
  const [remark, setRemark] = useState(assigning ? row.workingRemark : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const categoryPart = category !== (row.category ?? "") ? { category } : {};
    const message = await onSubmit(assigning
      ? { action: "assign", responsiblePerson: person, workingRemark: remark, ...categoryPart }
      : { action: "resolve", resolutionRemark: remark, ...categoryPart });
    setSaving(false);
    if (message) setError(message);
  }

  const summary = [
    ["BP SC Number", row.bpScNumber], ["Customer", row.customerName], ["Reported on", row.reportedAt ? new Date(row.reportedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""],
  ];
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4">
        {summary.map(([k, v]) => (
          <div key={k}>
            <div className="text-xs text-slate-400">{k}</div>
            <div className="mt-0.5 truncate text-sm font-semibold text-slate-800">{v || "-"}</div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          Issue <span className="font-mono">{issueNo(row.id)}</span>
          {row.issueType === "Fix deal" ? <Pill color="blue">Fix deal</Pill> : row.issueType === "Service Issue" ? <Pill color="amber">Service Issue</Pill> : row.issueType === "Technical Issue" ? <Pill color="amber">Technical Issue</Pill> : row.caseIssue ? <Pill color="blue">Page issue{row.pageKey && STAGE_LABEL[row.pageKey] ? ` · ${STAGE_LABEL[row.pageKey]}` : ""}</Pill> : <Pill color="gray">Customer issue</Pill>}
          {row.reportedBy && <span>reported by {row.reportedBy}</span>}
        </div>
        <div className="mt-1.5 whitespace-pre-wrap">{row.issue}</div>
        {row.remarks && <div className="mt-2 whitespace-pre-wrap text-slate-500">{row.remarks}</div>}
        {row.files?.length > 0 && <div className="mt-2"><Files files={row.files} /></div>}
      </div>
      {/* The data needed to fix this issue: the documents and / or the login result, by what the issue is about. */}
      <IssueContext key={row.id} row={row} />
      {/* Issue Type "Fix deal": correct the case details and / or upload the documents again (replaces their files at Document Receive). */}
      {row.issueType === "Fix deal" && !row.resolvedAt && <FixDealDetails key={`fixd-${row.id}`} row={row} />}
      {row.issueType === "Fix deal" && !row.resolvedAt && <FixDocument key={`fix-${row.id}`} row={row} />}
      {!row.resolvedAt && <IssueCategory key={`cat-${row.id}`} row={row} value={category} onChange={setCategory} />}
      <IssueActions key={`actions-${row.id}`} row={row} canReject={canReject} onRejected={onRejected} onIssueRejected={onIssueRejected} />
      {assigning ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <Label required>Responsible Person</Label>
            <DropSelect className="field" variant="dropdown" required value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">Select</option>
              {staff.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </DropSelect>
          </label>
          <label className="block sm:col-span-2"><Label>Working Remark</Label><textarea className="field min-h-[72px] py-2" value={remark} onChange={(e) => setRemark(e.target.value)} /></label>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-slate-600">Responsible person: <b className="font-medium text-slate-800">{row.responsiblePerson || "—"}</b>
            {row.workingRemark ? <span className="text-slate-500"> · {row.workingRemark}</span> : null}</div>
          <label className="block"><Label required>Resolution Remark</Label><textarea className="field min-h-[88px] py-2" value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="What was done to resolve it" required /></label>
        </div>
      )}
      <FormActions onCancel={onCancel} saving={saving} error={error} submitLabel={assigning ? "Assign" : "Mark resolved"} />
    </form>
  );
}

// Assign (toolbar): one responsible person for every ticked issue.
function BulkAssignForm({ count, staff, onSubmit, onCancel }) {
  const [person, setPerson] = useState("");
  const [remark, setRemark] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const message = await onSubmit({ responsiblePerson: person, workingRemark: remark });
    setSaving(false);
    if (message) setError(message);
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block">
        <Label required>Responsible Person</Label>
        <DropSelect className="field" variant="dropdown" required value={person} onChange={(e) => setPerson(e.target.value)}>
          <option value="">Select</option>
          {staff.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
        </DropSelect>
      </label>
      <label className="block"><Label>Working Remark</Label><textarea className="field min-h-[72px] py-2" value={remark} onChange={(e) => setRemark(e.target.value)} /></label>
      <FormActions onCancel={onCancel} saving={saving} error={error} submitLabel={count > 1 ? `Assign ${count} issues` : "Assign"} />
    </form>
  );
}

export default function IssuesProblemsPage() {
  const me = useMe();
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1, counts: {} });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportBp, setReportBp] = useState(""); // BP SC Number the report form starts with (Lost Deals row)
  const [modal, setModal] = useState(null);
  const [details, setDetails] = useState(null); // issue whose every column is shown (eye icon)
  const [staff, setStaff] = useState([]);
  const [selected, setSelected] = useState([]); // ticked issues waiting for a responsible person (Assign)
  const [assignOpen, setAssignOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(0);
  const [reload, setReload] = useState(0);
  const [category, setCategory] = useState(""); // Pending filter: "", Major, Minor, none
  const debouncedQuery = useDebouncedValue(q);
  const [issueType, setIssueType] = useState(""); // Issue Type filter, always in the toolbar
  const [filtersOpen, setFiltersOpen] = useState(false);
  const options = data.filterOptions ?? {};
  const filterDefs = [
    { key: "responsiblePerson", label: "Responsible person", options: options.responsiblePerson },
    { key: "reportedBy", label: "Reported by", options: options.reportedBy },
    { key: "branch", label: "Branch", options: options.branch },
    { key: "dealer", label: "Dealer", options: options.dealer },
    { key: "reported", label: "Reported date", type: "date" },
  ];
  const filters = useTableFilters(filterDefs, () => setPage(1));
  const filterQuery = new URLSearchParams(Object.entries(filters.values).filter(([, v]) => v)).toString();

  useEffect(() => { setNow(Date.now()); }, [data]);
  // Links from other pages (Document Receive issue) open this page already searching for the case.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("q");
    if (preset) setQ(preset);
  }, []);
  useEffect(() => {
    fetch("/api/staff").then((r) => (r.ok ? r.json() : [])).then(setStaff).catch(() => {});
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ tab, page: String(page), pageSize: String(pageSize) });
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (category && tab === "pending") params.set("category", category);
    if (issueType) params.set("type", issueType);
    for (const [key, value] of new URLSearchParams(filterQuery)) params.set(key, value);
    setLoading(true);
    fetch(`/api/issue-tracker?${params}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { rows: [], total: 0, page: 1, pages: 1, counts: {} }))
      .then((j) => { setData(j); setLoading(false); })
      .catch((error) => { if (error.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
  }, [tab, page, pageSize, debouncedQuery, reload, category, issueType, filterQuery]);

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  }

  async function report(body) {
    const res = await fetch("/api/issue-tracker", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json();
    if (!res.ok) return j.error;
    setReportOpen(false);
    setTab("pending");
    setPage(1);
    setReload((n) => n + 1);
    notify("Issue reported. It waits for a responsible person.");
    return null;
  }

  // Issue Type "Revert": the case goes back to the chosen page at once; a Revert row follows it in Pending.
  // A page Issue Type: the same call as the step pages (the case goes to Document Receive).
  async function reportCaseIssue(caseId, body, fromLost = false) {
    // A lost deal is restored to the page it was rejected from first (the same as Undo), then the issue is reported from there.
    if (fromLost) {
      const restore = await fetch("/api/issue-tracker/lost-deals/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [caseId] }) });
      const done = await restore.json().catch(() => ({}));
      if (!restore.ok || !done.restored?.length) return done.failed?.[0]?.error || done.error || "Could not bring the deal back from Lost Deals";
      setReload((n) => n + 1);
    }
    const res = await fetch(`/api/cases/${caseId}/issue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return `${fromLost ? "The deal is back from Lost Deals, but the issue was not reported: " : ""}${j.error || "Could not report the issue"}`;
    setReportOpen(false);
    setReload((n) => n + 1);
    notify(`Issue reported. Moved to ${STAGE_LABEL.documentReceive}.`);
    return null;
  }

  async function revertCase(body) {
    const res = await fetch("/api/issue-tracker/revert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return j.error ?? `Could not revert (server error ${res.status})`;
    setReportOpen(false);
    setTab("pending");
    setPage(1);
    setReload((n) => n + 1);
    notify(j.message ?? "Case reverted.");
    return null;
  }

  // Small in-app confirmation (replaces the browser alert box) before a Revert deletes page data.
  const [ask, setAsk] = useState(null);
  const confirmRevert = (text) => new Promise((resolve) => setAsk({ text, resolve }));
  const answer = (ok) => { ask?.resolve(ok); setAsk(null); };

  async function update(body) {
    const res = await fetch(`/api/issue-tracker/${modal.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json();
    if (!res.ok) return j.error;
    setModal(null);
    setReload((n) => n + 1);
    notify(body.action === "assign" ? "Responsible person assigned." : "Issue resolved.");
    return null;
  }

  const isHistory = tab === "history";
  const cols = [assignedToCol(data.defaultAssignees), ...BASE_COLS, ...(isHistory ? HISTORY_COLS : PENDING_COLS), assignmentCol(data.defaultAssignees)];
  // Only issues still waiting for a responsible person can be assigned (admin, management, the default assignee).
  const assignable = data.canAssign && !isHistory;
  const pickable = data.rows.filter((r) => r.step === "assign");
  const picked = pickable.filter((r) => selected.includes(r.id));

  const colCount = (isHistory ? 0 : 1) + 3 + cols.length + 2 + (isHistory ? 1 : 0);
  const tabs = [["pending", "Pending", data.counts?.pending ?? 0], ["history", "History", data.counts?.history ?? 0], ...(data.canAssign ? [["lost", "Lost Deals", data.lostDeals ?? 0]] : [])];
  // Step 1 is for admin / management; step 2 for the responsible person (or admin / management).
  const canUpdate = (r) => (r.step === "assign" ? Boolean(data.canAssign) : Boolean(data.canAssign) || (me?.name ?? "").trim().toLowerCase() === (r.responsiblePerson ?? "").trim().toLowerCase());

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={T.PAGE_TITLE}>Issues &amp; Problems</h1>
        </div>
        <Button onClick={() => { setReportBp(""); setReportOpen(true); }}><Plus size={16} /> Report issue</Button>
      </div>

      <div className={T.CARD}>
        <div className={T.TABS}>
          {tabs.map(([k, label, count]) => (
            <button key={k} onClick={() => { setTab(k); setPage(1); }} className={T.tabClass(tab === k)}>
              {label}<span className={T.tabCount(tab === k)}>{count}</span>
            </button>
          ))}
        </div>
        {tab === "lost" ? <LostDealsTable reload={reload} onReport={(bp) => { setReportBp(bp); setReportOpen(true); }} onRestored={(message) => { notify(message); setReload((n) => n + 1); }} /> : (<>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input placeholder="Search" aria-label="Search issues" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label="Filter by issue type" value={issueType} onChange={(e) => { setIssueType(e.target.value); setPage(1); }} className="field !h-9 !w-auto text-sm">
              <option value="">All issue types</option>
              {ISSUE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            {!isHistory && (
              <select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="field !h-9 !w-auto text-sm">
                <option value="">All categories</option>
                <option value="Major">Major</option>
                <option value="Minor">Minor</option>
                <option value="none">Not set</option>
              </select>
            )}
            <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className={T.TOOL_BUTTON}>
              <SlidersHorizontal size={14} /> Filters{filters.count > 0 ? ` (${filters.count})` : ""}
            </button>
            <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "issue" : "issues"}</div>
            {assignable && picked.length > 0 && <button type="button" onClick={() => setAssignOpen(true)} className={T.TOOL_BUTTON}>Assign{picked.length > 1 ? ` (${picked.length})` : ""}</button>}
          </div>
        </div>
        {filtersOpen && <FilterPanel defs={filterDefs} filters={filters} />}
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead>
              <tr>
                {!isHistory && (
                  <th className={`${T.TH} ${T.PIN_ACTION} ${T.PIN_PAD} ${T.ACTION_W} z-30`}>
                    <div className="flex items-center gap-3">
                      {assignable && pickable.length > 0 && <input type="checkbox" aria-label="Select all" className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[var(--color-brand)]" checked={picked.length === pickable.length} onChange={(e) => setSelected(e.target.checked ? pickable.map((r) => r.id) : [])} />}
                      Action
                    </div>
                  </th>
                )}
                <th style={detailsStyle(isHistory ? 0 : 104)} className={`${T.TH} sticky ${T.PIN_PAD} z-30`}>Details</th>
                <th style={{ left: (isHistory ? 0 : 104) + DETAILS_W }} className={`${T.TH} ${isHistory ? T.PIN_FIRST : T.PIN_AFTER_ACTION} ${T.PIN_EDGE} ${T.PIN_PAD} z-30`}>Customer</th>
                {cols.map((c, i) => <th key={`${c.label}-${i}`} className={T.TH}>{c.label}</th>)}
                <th className={T.TH}>Planned date</th>
                {isHistory && <th className={T.TH}>Actual date</th>}
                <th className={T.TH}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}><td colSpan={colCount} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>
              ))}
              {!loading && data.rows.map((r) => {
                const planned = r.step === "assign" ? r.assignPlannedAt : r.resolvePlannedAt;
                const overdue = now && planned && new Date(planned).getTime() < now;
                return (
                  <tr key={r.id} className={T.ROW}>
                    {!isHistory && (
                      <td className={`${td} ${T.PIN_ACTION} ${T.PIN_PAD} ${T.ACTION_W} z-10 ${T.PIN_BG}`}>
                        <div className="flex items-center gap-3">
                          {assignable && r.step === "assign" && <input type="checkbox" aria-label={`Select ${r.customerName || issueNo(r.id)}`} className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[var(--color-brand)]" checked={selected.includes(r.id)} onChange={(e) => setSelected((cur) => (e.target.checked ? [...cur, r.id] : cur.filter((id) => id !== r.id)))} />}
                          <button className={T.ROW_BUTTON} disabled={!canUpdate(r)} title={canUpdate(r) ? "" : "Not your step"} onClick={() => setModal(r)}>Update</button>
                        </div>
                      </td>
                    )}
                    <td style={detailsStyle(isHistory ? 0 : 104)} className={`${td} sticky ${T.PIN_PAD} z-10 ${T.PIN_BG}`}>
                      <DetailsButton onClick={() => setDetails(r)} name={r.customerName} />
                    </td>
                    <td style={{ left: (isHistory ? 0 : 104) + DETAILS_W }} className={`${td} ${isHistory ? T.PIN_FIRST : T.PIN_AFTER_ACTION} ${T.PIN_EDGE} ${T.PIN_PAD} z-10 ${T.PIN_BG}`}>
                      <span className="font-medium text-slate-900">{r.customerName || "—"}</span>
                    </td>
                    {cols.map((c, i) => (
                      <td key={`${c.label}-${i}`} className={`${td} ${c.mono ? T.MONO : ""}`}>{c.cell(r)}</td>
                    ))}
                    <td className={td}><DateCell value={isHistory ? r.resolvePlannedAt : planned} /></td>
                    {isHistory && <td className={td}><DateCell value={r.resolvedAt} /></td>}
                    <td className={td}>
                      {isHistory ? (r.rejected ? <Pill color="red">Rejected</Pill> : <Pill color="green">Completed</Pill>) : overdue ? <Pill color="red">Overdue</Pill> : <Pill color="amber">Pending</Pill>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loading && <MobileCardSkeleton />}
          {!loading && data.rows.length > 0 && (
            <MobileCardList>
              {data.rows.map((r) => {
                const planned = r.step === "assign" ? r.assignPlannedAt : r.resolvePlannedAt;
                const overdue = now && planned && new Date(planned).getTime() < now;
                return (
                  <MobileCard
                    key={r.id}
                    title={<span className="font-medium text-slate-900">{r.customerName || "—"}</span>}
                    sub={<span className={T.MONO}>{issueNo(r.id)}</span>}
                    badge={isHistory ? (r.rejected ? <Pill color="red">Rejected</Pill> : <Pill color="green">Completed</Pill>) : overdue ? <Pill color="red">Overdue</Pill> : <Pill color="amber">Pending</Pill>}
                    fields={[
                      ...cols.map((c) => ({ label: c.label, value: c.cell(r), mono: c.mono })),
                      { label: "Planned date", value: <DateCell value={isHistory ? r.resolvePlannedAt : planned} /> },
                      ...(isHistory ? [{ label: "Actual date", value: <DateCell value={r.resolvedAt} /> }] : []),
                    ]}
                    footer={!isHistory ? (
                      <button className={`${T.ROW_BUTTON} h-9 flex-1`} disabled={!canUpdate(r)} title={canUpdate(r) ? "" : "Not your step"} onClick={() => setModal(r)}>Update</button>
                    ) : null}
                  />
                );
              })}
            </MobileCardList>
          )}
          {!loading && data.rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <Inbox size={24} />
              <div className="text-sm font-medium text-slate-700">{q || issueType || filters.count || category ? "No matching issues" : isHistory ? "No closed issues yet" : "No pending issues"}</div>
            </div>
          )}
        </div>
        <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
        </>)}
      </div>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report an issue" subtitle="The date and your name are saved automatically." maxWidth="max-w-2xl">
        {reportOpen && <ReportForm initialBp={reportBp} canRestore={Boolean(data.canAssign)} onSubmit={report} onCaseIssue={reportCaseIssue} onRevert={revertCase} onConfirm={confirmRevert} onCancel={() => setReportOpen(false)} />}
      </Modal>
      <Modal open={!!ask} onClose={() => answer(false)} title="Revert this case?" maxWidth="max-w-md">
        {ask && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{ask.text}</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => answer(false)}>Cancel</Button>
              <Button type="button" onClick={() => answer(true)}>Yes, revert</Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.step === "assign" ? "Assign responsible person" : "Resolve issue"}
        subtitle={modal ? `${modal.customerName || "Customer"} · ${issueNo(modal.id)}` : ""} maxWidth={POPUP_WIDTH}>
        {modal && <UpdateForm row={modal} staff={staff} canReject={Boolean(data.canAssign)} onRejected={() => { setModal(null); setReload((n) => n + 1); notify("Deal rejected. The case moved to Lost Deals."); }} onIssueRejected={() => { setModal(null); setReload((n) => n + 1); notify("Issue rejected. It moved to History."); }} onSubmit={update} onCancel={() => setModal(null)} />}
      </Modal>
      <DetailsModal
        open={!!details}
        onClose={() => setDetails(null)}
        title="Issue details"
        caseId={details?.caseId}
        subtitle={details ? `${details.customerName || "—"} · ${issueNo(details.id)}` : ""}
        items={details ? [
          { label: "Customer", value: details.customerName },
          ...cols.map((c) => ({ label: c.label, value: c.cell(details), mono: c.mono })),
          { label: "Planned date", value: <DateCell value={isHistory ? details.resolvePlannedAt : details.step === "assign" ? details.assignPlannedAt : details.resolvePlannedAt} /> },
          ...(isHistory ? [{ label: "Actual date", value: <DateCell value={details.resolvedAt} /> }] : []),
        ] : []}
      />
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign responsible person" subtitle={`${picked.length} issue${picked.length > 1 ? "s" : ""} selected`} maxWidth="max-w-md">
        {assignOpen && <BulkAssignForm count={picked.length} staff={staff} onCancel={() => setAssignOpen(false)} onSubmit={async (body) => {
          let ok = 0;
          let firstError = "";
          for (const r of picked) {
            const res = await fetch(`/api/issue-tracker/${r.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "assign", ...body }) });
            if (res.ok) ok++; else firstError ||= (await res.json().catch(() => ({}))).error ?? "Could not assign";
          }
          if (!ok) return firstError;
          setAssignOpen(false);
          setSelected([]);
          setReload((n) => n + 1);
          notify(`Assigned ${ok} issue${ok > 1 ? "s" : ""} to ${body.responsiblePerson}.${ok < picked.length ? ` ${picked.length - ok} failed: ${firstError}` : ""}`);
          return null;
        }} />}
      </Modal>
      <Toast message={toast} />
    </div>
  );
}
