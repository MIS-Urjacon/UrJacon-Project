"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, Inbox, AlertTriangle, SlidersHorizontal } from "lucide-react";
import Modal from "@/components/Modal";
import { Pill, Toast, DateCell, CustomerCell } from "@/components/ui";
import * as T from "@/components/tableStyles";
import IssueReportForm from "@/components/steps/IssueReportForm";
import { TRACKER_TYPES } from "@/lib/issues";
import { BulkAssign, RowBox, SelectAllBox, useCanAssign, useSelection } from "@/components/BulkAssign";
import AssigneeCell, { AssignmentCell } from "@/components/AssigneeCell";
import { fetchFilterOptions, FilterPanel, InlineFilters, useTableFilters } from "@/components/TableFilters";
import { STAGE_LABEL, tatFor } from "@/lib/workflow";
import { formatDelay, scheduleTiming } from "@/lib/tatTiming";
import { useTat } from "@/lib/useTat";
import { STEP_PAGE } from "@/lib/access";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { DetailsButton, DetailsModal, DETAILS_W, detailsStyle } from "@/components/RowDetails";
import PortalCheck from "@/components/steps/PortalCheck";
import RowDocuments from "@/components/steps/RowDocuments";
import { POPUP_WIDTH } from "@/lib/popup";
import { paymentCounterCell, showsPaymentCounter } from "@/lib/paymentCounter";

// Only data every step table shows: BP SC Number and Customer (Source / Brand are not columns on the case pages).
const FILTER_DEFS = [
  { key: "bp", label: "BP SC Number", get: (r) => r.bpScNumber },
  { key: "customer", label: "Customer Name", get: (r) => r.customerName },
];
// More filters of every case page (2026-12-21): fixed lists (State, Payment Mode) and the masters (Branch, Dealer, Route), plus a date range
// (the day the case arrived at the page in Pending, the day it was done in History). The server applies them (`filter.<key>` parameters).
const STATE_FILTER = { key: "state", label: "State", options: ["Chhattisgarh", "Odisha"], get: (r) => r.state };
const PAYMENT_FILTER = { key: "paymentMode", label: "Payment Mode", options: ["Cash", "Loan", "Subsidy Cheque"], get: () => "" };
const DATE_FILTER = { key: "date", label: "Date", type: "date", hint: "Date the case arrived at this page (Pending) or was done (History)", get: () => "" };

// The Customer column is drawn by StepPage itself (pinned on the left; the Portal status sits where the Case ID column used to be).
const IDENTITY = new Set(["Customer", "Customer Name"]);
const EMPTY = <span className="text-slate-300">—</span>;
// "Days Since Payment" column (pages after Bank 70% received / 90% Payment Received = Yes): Day 1 is the day after the money came.
const counterCell = (r) => {
  const c = paymentCounterCell(r);
  return c ? <span className="whitespace-nowrap font-medium text-slate-700" title={c.title}>{c.text}</span> : EMPTY;
};
const cellClass = (c) => `${T.TD} ${c.num ? T.NUM : ""} ${c.mono ? T.MONO : ""} ${c.tone ? T.TONE[c.tone] : ""}`;

/**
 * One pipeline step: a Pending tab (cases waiting at this step) and a History
 * tab (cases already submitted). The Action button opens the step's popup form.
 */
export default function StepPage({
  stepKey,
  title,
  subtitle,
  columns,
  historyColumns = [], // this step's own submitted data, shown in History only
  Form,
  pendingStatus,
  afterAssigned = [], // extra columns right after Assigned To (Survey List: Office)
  statusFirst = false, // show the Status column right after Portal instead of last
  modalTitle,
  modalWidth,
  modalBodyClass,
  showIssueTab = false, // split open issues into their own actionable queue
  issuesInPending = false, // no Issue data tab: a case with an open issue stays in Pending (it is handled from Issues & Problems)
  extraTab, // optional: one more tab { key, label, Component } shown after History
  headerAction, // optional: (ctx) => node, shown at the right of the page title (ctx = { reload, notify })
  subSections, // optional: [{ label, value }] state sub-sections under the tabs (Inspection Pending: Chhattisgarh / Odisha); the first is shown first
}) {
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState({ total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [section, setSection] = useState(subSections?.[0]?.value ?? "");
  const [pageSize, setPageSize] = useState(25);
  const [modal, setModal] = useState(null); // { row, readOnly }
  const [toast, setToast] = useState("");
  const [issueRows, setIssueRows] = useState(null); // cases whose issue is being reported (ticked rows)
  const [details, setDetails] = useState(null); // case whose every column is shown (eye icon)
  const [masters, setMasters] = useState({});
  useEffect(() => {
    fetch("/api/masters").then((r) => (r.ok ? r.json() : {})).then((m) => setMasters(m ?? {})).catch(() => {});
  }, []);
  // Inspection Pending's CG / Odisha sub-sections already use the State parameter, so it gets no State dropdown.
  const [moreOpen, setMoreOpen] = useState(false);
  const moreDefs = useMemo(() => [
    ...(subSections ? [] : [STATE_FILTER]),
    { key: "branch", label: "Branch", options: masters.branch ?? [], get: (r) => r.branch },
    { key: "dealer", label: "Dealer", options: masters.dealer ?? [], get: (r) => r.dealer },
    { key: "route", label: "Route", options: masters.route ?? [], get: (r) => r.route },
    PAYMENT_FILTER,
    DATE_FILTER,
  ], [masters, subSections]);
  const filterDefs = useMemo(() => [...FILTER_DEFS, ...moreDefs], [moreDefs]);
  const filters = useTableFilters(filterDefs, () => setPage(1));
  const moreCount = moreDefs.reduce((n, d) => n + (d.type === "date" ? (filters.values[`${d.key}From`] || filters.values[`${d.key}To`] ? 1 : 0) : filters.values[d.key] ? 1 : 0), 0);
  const debouncedQuery = useDebouncedValue(q);
  // The top-bar search opens a page with ?q=<customer>: start the page's own search with it.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("q");
    if (preset) setQ(preset);
  }, []);

  function requestParams() {
    const params = new URLSearchParams({ paginate: "1", step: stepKey, tab, page: String(page), pageSize: String(pageSize) });
    if (showIssueTab) params.set("issueTabs", "1");
    else if (issuesInPending) params.set("issueTabs", "pending");
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (subSections && section) params.set("filter.state", section);
    Object.entries(filters.values).forEach(([key, value]) => { if (value) params.set(`filter.${key}`, value); });
    return params;
  }

  function searchFilterOptions(key, term, signal) {
    return fetchFilterOptions("/api/cases", requestParams(), key, term, signal);
  }

  async function load(options = {}) {
    const params = requestParams();
    const response = await fetch(`/api/cases?${params}`, { cache: "no-store", signal: options.signal });
    const data = response.ok ? await response.json() : { rows: [], total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} };
    setRows(data.rows);
    setResult(data);
    setLoading(false);
  }
  useEffect(() => {
    if (tab === extraTab?.key) return;
    const controller = new AbortController();
    setLoading(true);
    load({ signal: controller.signal }).catch((error) => { if (error.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey, tab, page, pageSize, debouncedQuery, filters.values, showIssueTab, issuesInPending, extraTab?.key, section]);

  const { tat, now } = useTat(); // Settings > TAT: Planned / Actual / Delay
  const timing = (r) => scheduleTiming(r.schedule?.[stepKey], stepKey, tat, now);
  const delayCell = (t) => {
    const unit = tatFor(stepKey, tat).unit;
    if (t.status === "late") return <span className="whitespace-nowrap font-medium tabular-nums text-rose-600">Delayed {formatDelay(t.delayMs, unit)}</span>;
    if (t.status === "early") return <span className="whitespace-nowrap font-medium tabular-nums text-sky-700">Early {formatDelay(t.delayMs, unit)}</span>;
    if (t.status === "ontime") return <span className="whitespace-nowrap font-medium text-emerald-700">On time</span>;
    return <span className="whitespace-nowrap text-xs text-slate-400">No TAT</span>;
  };
  const entry = (r) => r.steps?.[stepKey];
  // Is the case in the portal (a row of the saved MIS)? Shown in place of the Case ID column, in Pending and History: one request for the
  // rows shown; nothing is claimed without a MIS.
  const [portal, setPortal] = useState(null);
  const portalKey = rows.map((r) => String(r.bpScNumber ?? "").replace(/\s+/g, "")).filter(Boolean).join(",");
  useEffect(() => {
    if (!portalKey) return undefined;
    const controller = new AbortController();
    fetch(`/api/login-mis?bps=${encodeURIComponent(portalKey)}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setPortal(j?.available ? j.map : null))
      .catch(() => {});
    return () => controller.abort();
  }, [portalKey]);
  const portalCell = (r) => {
    const info = portal?.[String(r.bpScNumber ?? "").replace(/\s+/g, "")];
    if (!info) return EMPTY;
    return info.found
      ? <span className="inline-flex items-center gap-2 whitespace-nowrap"><Pill color="green">In portal</Pill>{info.status ? <span className="text-xs text-slate-500">{info.status}</span> : null}</span>
      : <Pill color="red">Not in portal</Pill>;
  };
  const isIssueTab = tab === "issues";
  const isWorkTab = tab === "pending" || isIssueTab;
  const cur = result.page || 1;
  const shown = rows;
  const assignmentPage = STEP_PAGE[stepKey];
  // Make Reference runs beside the case's own page: it has no Assign (its owner is set in Settings > Assignees) and no Report Issue.
  const besideCase = stepKey === "makeReference";
  const canBulkAssign = useCanAssign(assignmentPage);
  const canBulk = canBulkAssign && !besideCase;
  // Report Issue exists on every step after Document Verification; ticking rows offers it (and Assign).
  const hasReport = stepKey !== "nameCheck" && stepKey !== "documentReceive" && !besideCase;
  const showBoxes = canBulk || hasReport;
  const sel = useSelection(isWorkTab ? shown : []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function submit(data, options) {
    const res = await fetch(`/api/cases/${modal.row.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ step: stepKey, data, ...options }),
    });
    // A server crash answers with an empty body: show a readable message instead of a JSON error.
    const j = await res.json().catch(() => ({ error: `The server could not save this (error ${res.status}). Please try again.` }));
    if (!res.ok) return j.error;
    setModal(null);
    notify(
      options?.action === "file-ready"
        ? "File ready. Assign the case to a different employee for submission."
        : options?.action === "save-dcr"
        ? "DCR saved. Reopen the pending case to upload Work Completion."
        : options?.action === "return-file"
        ? "File returned for preparation."
        : j.stage === stepKey
        ? `Saved on hold. The case stays in ${isIssueTab ? "Issue data" : "Pending"}.`
        : stepKey === "siteSurvey" && j.steps?.siteSurvey?.status === "done" && j.stage !== "siteSurvey" && j.stage !== "done"
        ? `Survey completed. The case continues at ${STAGE_LABEL[j.stage]}.`
        : stepKey === "makeReference" && j.steps?.makeReference?.status === "done"
        ? `Reference made. The case continues at ${STAGE_LABEL[j.stage]}.`
        : stepKey === "tariffCheck" && j.steps?.tariffCheck?.status === "done" && j.stage !== "tariffCheck" && j.stage !== "done"
        ? `Tariff check completed. The case continues at ${STAGE_LABEL[j.stage]}.`
        : `Submitted. Moved to ${STAGE_LABEL[j.stage]}.`
    );
    load();
    return null;
  }

  // Report an issue: the case goes back to Document Verification & Name Check.
  async function reportIssue(data) {
    let ok = 0;
    let firstError = "";
    // "Fix deal" / "Service Issue": an Issues & Problems issue (the case does not move; it is handled there).
    const trackerOnly = TRACKER_TYPES.includes(data.type);
    for (const row of issueRows) {
      const res = await fetch(trackerOnly ? "/api/issue-tracker" : `/api/cases/${row.id}/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trackerOnly
          ? { bpScNumber: row.bpScNumber, customerName: row.customerName, issueType: data.type, issue: data.description, files: data.files }
          : data),
      });
      if (res.ok) ok++;
      else firstError ||= (await res.json()).error;
    }
    if (ok === 0) return firstError || "Could not report the issue";
    const failed = issueRows.length - ok;
    setIssueRows(null);
    sel.clear();
    notify(
      `Issue reported for ${ok} case${ok > 1 ? "s" : ""}. ${trackerOnly ? "See it in Issues & Problems." : `Moved to ${STAGE_LABEL.documentReceive}.`}${failed ? ` ${failed} failed: ${firstError}` : ""}`
    );
    load();
    return null;
  }

  const tabs = [
    ["pending", "Pending", result.counts?.pending ?? 0],
    ...(showIssueTab ? [["issues", "Issue data", result.counts?.issues ?? 0]] : []),
    ["history", "History", result.counts?.history ?? 0],
    ...(extraTab ? [[extraTab.key, extraTab.label, null]] : []),
  ];

  const revertOnPage = (row) => {
    const revert = row.revert;
    if (!revert?.at) return null;
    if (isWorkTab) return revert.open && row.stage === stepKey ? revert : null;
    return stepKey === revert.toStep && entry(row)?.submittedAt >= revert.at ? revert : null;
  };
  // An open Issues & Problems row for the case (`trackerIssueOpen`) colours it like a page issue, wherever the case is waiting.
  const issueOnPage = (row) => isIssueTab || (isWorkTab && ((row.stage === stepKey && Boolean(row.issue?.open)) || Boolean(row.trackerIssueOpen)));
  // A reverted case waiting on the page it was reverted to (not on the pages after it): red dot in front of the customer (the server lists these first).
  const revertDot = (row) => (isWorkTab && revertOnPage(row) && (!row.revert.toStep || row.revert.toStep === stepKey) ? <span title="Reverted" aria-label="Reverted" className="mr-2 inline-block size-2 shrink-0 rounded-full bg-red-500 align-middle" /> : null);
  const customerCell = (row) => { const dot = revertDot(row); return dot ? <div className="flex items-center">{dot}<CustomerCell row={row} /></div> : <CustomerCell row={row} />; };
  const revertStatus = (revert) => <Pill color={revert.open ? "amber" : "green"}>{revert.open ? "Reverted" : "Revert Resolved"}</Pill>;
  const revertColumn = { label: "Revert Remark", cell: (row) => {
    const revert = revertOnPage(row);
    return revert ? <span className="block min-w-40 max-w-xs whitespace-pre-wrap break-words">{revert.reason || EMPTY}</span> : null;
  } };
  const pageCols = columns.flat(3).filter((c) => c && !IDENTITY.has(c.label));
  if (shown.some(revertOnPage)) pageCols.push(revertColumn);
  const histCols = tab === "history" ? historyColumns.flat(3).filter(Boolean) : [];
  const colCount = (isWorkTab ? 1 : 0) + 1 + 4 + afterAssigned.length + pageCols.length + histCols.length + 4 + (showsPaymentCounter(stepKey) ? 1 : 0) + (tab === "history" ? 2 : 0);
  const pinCustomer = isWorkTab ? T.PIN_AFTER_ACTION : T.PIN_FIRST;
  // The eye (Details) column sits right after Action, so Customer is pinned after it.
  const detailsLeft = isWorkTab ? 104 : 0;
  const customerStyle = { left: detailsLeft + DETAILS_W };
  const workflowStatus = (r) => {
    const e = entry(r);
    const sch = r.schedule?.[stepKey];
    if (isWorkTab && pendingStatus) return pendingStatus(r);
    return tab === "history" ? (
      e?.status === "hold" ? <Pill color="red">Sent back</Pill> : <Pill color="green">Completed</Pill>
    ) : (e?.status === "hold" && !(sch?.timestamp && e.submittedAt && sch.timestamp > e.submittedAt)) || (stepKey === "documentReceive" && r.steps?.nameCheck?.status === "hold") ? (
      <Pill color="red">{stepKey === "documentReceive" ? "Need correction" : "On hold"}</Pill>
    ) : (
      <Pill color="amber">Pending</Pill>
    );
  };
  const statusPill = (row) => {
    const revert = revertOnPage(row);
    return revert ? <div className="flex flex-wrap gap-1">{revertStatus(revert)}{workflowStatus(row)}</div> : workflowStatus(row);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className={headerAction ? "flex flex-wrap items-end justify-between gap-4" : undefined}>
        <div>
          <h1 className={T.PAGE_TITLE}>{title}</h1>
        </div>
        {headerAction?.({ reload: load, notify })}
      </div>

      <section className={T.CARD}>
        <div className={T.TABS}>
          {tabs.map(([k, label, count]) => (
            <button
              key={k}
              onClick={() => {
                setTab(k);
                setPage(1);
                sel.clear();
              }}
              className={T.tabClass(tab === k)}
            >
              {label}
              {count !== null && (
                <span className={T.tabCount(tab === k)} title={k === "pending" && (result.counts?.onIssue ?? 0) > 0 ? "Pending / cases on an open issue (handled in Issues & Problems, they come back here when it is closed)" : undefined}>
                  {count}
                  {k === "pending" && (result.counts?.onIssue ?? 0) > 0 && <span className="text-rose-500">/{result.counts.onIssue}</span>}
                </span>
              )}
            </button>
          ))}
        </div>

        {subSections && !(extraTab && tab === extraTab.key) && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 px-4 py-2.5 sm:px-5" role="tablist" aria-label="Customers">
            {subSections.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={section === item.value}
                onClick={() => { setSection(item.value); setPage(1); sel.clear(); }}
                className={`h-8 rounded-lg border px-3 text-[13px] transition-colors ${section === item.value ? "border-brand-dark bg-brand-50 font-medium text-brand-dark" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {extraTab && tab === extraTab.key ? (
          <extraTab.Component />
        ) : (
          <>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input
              placeholder="Search"
              aria-label="Search customer, BP SC number, village"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className={T.SEARCH_INPUT}
            />
          </div>
          <InlineFilters defs={FILTER_DEFS} filters={filters} options={result.filterOptions} searchOptions={searchFilterOptions} />
          <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen}
            className={`${T.TOOL_BUTTON} ${moreOpen || moreCount ? "border-brand/40 text-brand-dark" : ""}`}>
            <SlidersHorizontal size={15} /> Filters
            {moreCount > 0 && <span className="rounded-md bg-brand-50 px-1.5 font-mono text-[11px] tabular-nums text-brand-dark">{moreCount}</span>}
          </button>
          <div className="flex items-center gap-3">
            <div className="text-sm tabular-nums text-slate-500">
              {result.total} {result.total === 1 ? "case" : "cases"}
            </div>
            {hasReport && sel.selected.length > 0 && (
              <button type="button" onClick={() => setIssueRows(sel.selected)} className={T.WARN_BUTTON}>
                <AlertTriangle size={16} />
                Report issue{sel.selected.length > 1 ? ` (${sel.selected.length})` : ""}
              </button>
            )}
            {canBulk && <BulkAssign type="case" page={assignmentPage} sel={sel} onDone={(message) => { sel.clear(); notify(message); load(); }} />}
          </div>
        </div>
        {moreOpen && <FilterPanel defs={moreDefs} filters={filters} />}
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead>
              <tr>
                {isWorkTab && (
                  <th className={`${T.TH} ${T.PIN_ACTION} ${T.PIN_PAD} ${T.ACTION_W} z-30`}>
                    <div className="flex items-center gap-3">
                      {showBoxes && <SelectAllBox sel={sel} />}
                      Action
                    </div>
                  </th>
                )}
                <th style={detailsStyle(detailsLeft)} className={`${T.TH} sticky ${T.PIN_PAD} z-30`}>Details</th>
                <th style={customerStyle} className={`${T.TH} ${pinCustomer} ${T.PIN_EDGE} ${T.PIN_PAD} z-30`}>Customer</th>
                <th className={T.TH}>Assigned To</th>
                {afterAssigned.map((c) => <th key={`aa-${c.label}`} className={T.TH}>{c.label}</th>)}
                <th className={T.TH}>Portal</th>
                {statusFirst && <th className={T.TH}>Status</th>}
                <th className={T.TH}>Timestamp</th>
                {pageCols.map((c, i) => (
                  <th key={`${c.label}-${i}`} className={`${T.TH} ${c.num ? "text-right" : ""}`}>
                    {c.label}
                  </th>
                ))}
                {histCols.map((c, i) => (
                  <th key={`h-${c.label}-${i}`} className={`${T.TH} ${c.num ? "text-right" : ""}`}>
                    {c.label}
                  </th>
                ))}
                <th className={T.TH}>Documents</th>
                {showsPaymentCounter(stepKey) && <th className={T.TH}>Days Since Payment</th>}
                <th className={T.TH}>Assignment</th>
                <th className={T.TH}>Planned Date</th>
                {tab === "history" && <th className={T.TH}>Actual Date</th>}
                {tab === "history" && <th className={T.TH}>Delay</th>}
                {!statusFirst && <th className={T.TH}>Status</th>}
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={colCount} className="h-12 border-b border-slate-100 px-4">
                      <div className="skeleton h-4 w-full max-w-[900px]" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                shown.map((r) => {
                  const e = entry(r);
                  const sch = r.schedule?.[stepKey];
                  const t = timing(r);
                  const picked = isWorkTab && sel.isChecked(r.id);
                  const special = stepKey === "paymentWorkStart" && r.steps?.paymentWorkStart?.corridor === "Special";
                  const hasIssue = issueOnPage(r);
                  const pinBg = hasIssue ? (picked ? "bg-rose-100" : "bg-rose-50 group-hover:bg-rose-100/60")
                    : picked ? T.PIN_BG_SELECTED : special ? "bg-yellow-50 group-hover:bg-yellow-100/60" : T.PIN_BG;
                  const rowClass = hasIssue ? (picked ? "bg-rose-100" : "group bg-rose-50 transition-colors hover:bg-rose-100/60")
                    : picked ? T.ROW_SELECTED : special ? "group bg-yellow-50 transition-colors hover:bg-yellow-100/60" : T.ROW;
                  const who0 = stepKey === "siteSurvey" && tab === "pending" && r.surveyAssigneesLabel != null ? { ...r, assigneesLabel: r.surveyAssigneesLabel, defaultAssigneesLabel: r.surveyDefaultAssigneesLabel, assigneesAuto: r.surveyAssigneesAuto, assigneesDefault: r.surveyAssigneesDefault, assignedBy: r.surveyAssignedBy, assignedAt: r.surveyAssignedAt } : stepKey === "makeReference" && r.referenceAssigneesLabel != null ? { ...r, assigneesLabel: r.referenceAssigneesLabel, defaultAssigneesLabel: "", assigneesAuto: true, assigneesDefault: true, assignedBy: "", assignedAt: "" } : r;
                  const who = stepKey === "tariffCheck" && tab === "pending" && r.tariffAssigneesLabel != null ? { ...r, assigneesLabel: r.tariffAssigneesLabel, defaultAssigneesLabel: r.tariffDefaultAssigneesLabel, assigneesAuto: r.tariffAssigneesAuto, assigneesDefault: r.tariffAssigneesDefault, assignedBy: r.tariffAssignedBy, assignedAt: r.tariffAssignedAt } : who0;
                  return (
                    <tr key={r.id} className={rowClass}>
                      {isWorkTab && (
                        <td className={`${T.TD} ${T.PIN_ACTION} ${T.PIN_PAD} ${T.ACTION_W} z-10 ${pinBg}`}>
                          <div className="flex items-center gap-3">
                            {showBoxes && <RowBox sel={sel} row={r} />}
                            <button onClick={() => setModal({ row: r, readOnly: false })} className={T.ROW_BUTTON}>
                              Update
                            </button>
                          </div>
                        </td>
                      )}
                      <td style={detailsStyle(detailsLeft)} className={`${T.TD} sticky ${T.PIN_PAD} z-10 ${pinBg}`}>
                        <DetailsButton onClick={() => setDetails(r)} name={r.customerName} />
                      </td>
                      <td style={customerStyle} className={`${T.TD} ${pinCustomer} ${T.PIN_EDGE} ${T.PIN_PAD} z-10 ${pinBg}`}>
                        {customerCell(r)}
                      </td>
                      <td className={T.TD}>
                        <AssigneeCell row={who} />
                      </td>
                      {afterAssigned.map((c) => <td key={`aa-${c.label}`} className={cellClass(c)}>{c.cell(r) ?? EMPTY}</td>)}
                      <td className={T.TD}>{portalCell(r)}</td>
                      {statusFirst && <td className={T.TD}>{statusPill(r)}</td>}
                      <td className={T.TD}>
                        <DateCell value={sch?.timestamp} />
                      </td>
                      {pageCols.map((c, i) => (
                        <td key={`${c.label}-${i}`} className={cellClass(c)}>
                          {c.cell(r) ?? EMPTY}
                        </td>
                      ))}
                      {histCols.map((c, i) => (
                        <td key={`h-${c.label}-${i}`} className={cellClass(c)}>
                          {c.cell(r) ?? EMPTY}
                        </td>
                      ))}
                      <td className={T.TD}>{r.documents?.length ? <RowDocuments row={r} /> : EMPTY}</td>
                      {showsPaymentCounter(stepKey) && <td className={T.TD}>{counterCell(r)}</td>}
                      <td className={T.TD}>
                        <AssignmentCell row={who} />
                      </td>
                      <td className={T.TD}>
                        <DateCell value={t.planned} />
                      </td>
                      {tab === "history" && (
                        <>
                          <td className={T.TD}>
                            <DateCell value={t.actual} />
                          </td>
                          <td className={T.TD}>{delayCell(t)}</td>
                        </>
                      )}
                      {!statusFirst && <td className={T.TD}>{statusPill(r)}</td>}
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {loading && <MobileCardSkeleton />}
          {!loading && shown.length > 0 && (
            <MobileCardList>
              {shown.map((r) => {
                const sch = r.schedule?.[stepKey];
                const t = timing(r);
                const picked = isWorkTab && sel.isChecked(r.id);
                const who0 = stepKey === "siteSurvey" && tab === "pending" && r.surveyAssigneesLabel != null ? { ...r, assigneesLabel: r.surveyAssigneesLabel, defaultAssigneesLabel: r.surveyDefaultAssigneesLabel, assigneesAuto: r.surveyAssigneesAuto, assigneesDefault: r.surveyAssigneesDefault, assignedBy: r.surveyAssignedBy, assignedAt: r.surveyAssignedAt } : stepKey === "makeReference" && r.referenceAssigneesLabel != null ? { ...r, assigneesLabel: r.referenceAssigneesLabel, defaultAssigneesLabel: "", assigneesAuto: true, assigneesDefault: true, assignedBy: "", assignedAt: "" } : r;
                const who = stepKey === "tariffCheck" && tab === "pending" && r.tariffAssigneesLabel != null ? { ...r, assigneesLabel: r.tariffAssigneesLabel, defaultAssigneesLabel: r.tariffDefaultAssigneesLabel, assigneesAuto: r.tariffAssigneesAuto, assigneesDefault: r.tariffAssigneesDefault, assignedBy: r.tariffAssignedBy, assignedAt: r.tariffAssignedAt } : who0;
                const field = (c) => ({ label: c.label, value: c.cell(r) ?? EMPTY, num: c.num, mono: c.mono, tone: c.tone });
                return (
                  <MobileCard
                    key={r.id}
                    selected={picked}
                    issue={issueOnPage(r)}
                    highlight={stepKey === "paymentWorkStart" && r.steps?.paymentWorkStart?.corridor === "Special"}
                    checkbox={isWorkTab && showBoxes ? <RowBox sel={sel} row={r} /> : null}
                    title={customerCell(r)}
                    sub={<><span className={T.MONO}>{r.id}</span>{sch?.timestamp ? <> · <DateCell value={sch.timestamp} /></> : null}</>}
                    badge={statusPill(r)}
                    documents={r.documents?.length ? <RowDocuments row={r} /> : null}
                    fields={[
                      ...pageCols.map(field),
                      ...histCols.map(field),
                      { label: "Assigned To", value: <AssigneeCell row={who} /> },
                      ...afterAssigned.map(field),
                      { label: "Portal", value: portalCell(r) },
                      ...(showsPaymentCounter(stepKey) ? [{ label: "Days Since Payment", value: counterCell(r) }] : []),
                      { label: "Assignment", value: <AssignmentCell row={who} /> },
                      { label: "Planned Date", value: <DateCell value={t.planned} /> },
                      ...(tab === "history" ? [
                        { label: "Actual Date", value: <DateCell value={t.actual} /> },
                        { label: "Delay", value: delayCell(t) },
                      ] : []),
                    ]}
                    footer={isWorkTab ? (
                      <button onClick={() => setModal({ row: r, readOnly: false })} className={`${T.ROW_BUTTON} h-9 flex-1`}>
                        Update
                      </button>
                    ) : null}
                  />
                );
              })}
            </MobileCardList>
          )}

          {!loading && shown.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <Inbox size={24} />
              <div className="text-sm font-medium text-slate-700">
                {filters.count || q ? "No matching cases" : isIssueTab ? "No open issues" : tab === "pending" ? "No pending cases" : "No history yet"}
              </div>
              <div className="text-sm">
                {filters.count || q
                  ? "Change or clear the search and filters"
                  : isIssueTab
                  ? "Cases sent to Document Receive with an open issue appear here"
                  : tab === "pending"
                  ? "New cases appear here when the previous step is submitted"
                  : "Submitted cases show up here"}
              </div>
            </div>
          )}
        </div>

        <TablePagination page={cur} pages={result.pages || 1} pageSize={pageSize} total={result.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
          </>
        )}
      </section>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modalTitle}
        subtitle={modal ? `${modal.row.customerName} · ${modal.row.bpScNumber}` : ""}
        maxWidth={POPUP_WIDTH}
        bodyClass={modalBodyClass}
      >
        {modal && !modal.readOnly && <PortalCheck key={`portal-${modal.row.id}`} row={modal.row} />}
        {modal && revertOnPage(modal.row) && (
          <div className="mb-4 rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {revertStatus(modal.row.revert)}
            <p className="mt-2 whitespace-pre-wrap break-words"><b>Revert Remark</b> {modal.row.revert.reason || EMPTY}</p>
          </div>
        )}
        {modal && (
          <Form
            key={modal.row.id}
            stepKey={stepKey}
            row={modal.row}
            readOnly={modal.readOnly}
            onSubmit={submit}
            onCancel={() => setModal(null)}
          />
        )}
      </Modal>

      <Modal
        open={!!issueRows}
        onClose={() => setIssueRows(null)}
        title="Report Issue"
        subtitle={issueRows ? (issueRows.length > 1 ? `${issueRows.length} cases selected` : `${issueRows[0].customerName} · ${issueRows[0].bpScNumber}`) : ""}
        maxWidth="max-w-2xl"
      >
        {issueRows && (
          <IssueReportForm
            key={issueRows.map((r) => r.id).join(",")}
            row={issueRows[0]}
            count={issueRows.length}
            stepKey={stepKey}
            allowTrackerTypes
            onSubmit={reportIssue}
            onCancel={() => setIssueRows(null)}
          />
        )}
      </Modal>

      <DetailsModal
        open={!!details}
        onClose={() => setDetails(null)}
        title="Case details"
        caseId={details?.id}
        subtitle={details ? `${details.customerName} · ${details.id}` : ""}
        items={details ? (() => {
          const r = details;
          const sch = r.schedule?.[stepKey];
          const t = timing(r);
          const field = (c) => ({ label: c.label, value: c.cell(r) ?? EMPTY, mono: c.mono });
          return [
            { label: "Customer", value: <CustomerCell row={r} /> },
            { label: "Case ID", value: r.id, mono: true },
            { label: "Timestamp", value: <DateCell value={sch?.timestamp} /> },
            ...pageCols.map(field),
            ...histCols.map(field),
            { label: "Assigned To", value: <AssigneeCell row={r} /> },
            ...(showsPaymentCounter(stepKey) ? [{ label: "Days Since Payment", value: counterCell(r) }] : []),
            { label: "Assignment", value: <AssignmentCell row={r} /> },
            { label: "Planned Date", value: <DateCell value={t.planned} /> },
            ...(tab === "history" ? [{ label: "Actual Date", value: <DateCell value={t.actual} /> }, { label: "Delay", value: delayCell(t) }] : []),
            { label: "Status", value: statusPill(r) },
          ];
        })() : []}
      />

      <Toast message={toast} />
    </div>
  );
}
