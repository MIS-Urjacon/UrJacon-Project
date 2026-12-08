"use client";
import { useEffect, useState } from "react";
import { Search, Inbox, AlertTriangle } from "lucide-react";
import Modal from "@/components/Modal";
import { Pill, Toast, DateCell, CustomerCell } from "@/components/ui";
import * as T from "@/components/tableStyles";
import IssueReportForm from "@/components/steps/IssueReportForm";
import { BulkAssign, RowBox, SelectAllBox, useCanAssign, useSelection } from "@/components/BulkAssign";
import AssigneeCell, { AssignmentCell } from "@/components/AssigneeCell";
import { fetchFilterOptions, InlineFilters, useTableFilters } from "@/components/TableFilters";
import { STAGE_LABEL, tatFor } from "@/lib/workflow";
import { formatDelay, scheduleTiming } from "@/lib/tatTiming";
import { useTat } from "@/lib/useTat";
import { STEP_PAGE } from "@/lib/access";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { DetailsButton, DetailsModal, DETAILS_W, detailsStyle } from "@/components/RowDetails";
import PortalCheck from "@/components/steps/PortalCheck";

// Only data every step table shows: BP SC Number and Customer (Source / Brand are not columns on the case pages).
const FILTER_DEFS = [
  { key: "bp", label: "BP SC Number", get: (r) => r.bpScNumber },
  { key: "customer", label: "Customer Name", get: (r) => r.customerName },
];

// The Customer column is drawn by StepPage itself (pinned on the left, Case ID next to it).
const IDENTITY = new Set(["Customer", "Customer Name"]);
const EMPTY = <span className="text-slate-300">—</span>;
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
  statusFirst = false, // show the Status column right after Case ID instead of last
  modalTitle,
  modalWidth,
  modalBodyClass,
  showIssueTab = false, // split open issues into their own actionable queue
  issuesInPending = false, // no Issue data tab: a case with an open issue stays in Pending (it is handled from Issues & Problems)
  extraTab, // optional: one more tab { key, label, Component } shown after History
  headerAction, // optional: (ctx) => node, shown at the right of the page title (ctx = { reload, notify })
}) {
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState({ total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [modal, setModal] = useState(null); // { row, readOnly }
  const [toast, setToast] = useState("");
  const [issueRows, setIssueRows] = useState(null); // cases whose issue is being reported (ticked rows)
  const [details, setDetails] = useState(null); // case whose every column is shown (eye icon)
  const filterDefs = FILTER_DEFS;
  const filters = useTableFilters(filterDefs, () => setPage(1));
  const debouncedQuery = useDebouncedValue(q);

  function requestParams() {
    const params = new URLSearchParams({ paginate: "1", step: stepKey, tab, page: String(page), pageSize: String(pageSize) });
    if (showIssueTab) params.set("issueTabs", "1");
    else if (issuesInPending) params.set("issueTabs", "pending");
    if (debouncedQuery) params.set("q", debouncedQuery);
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
  }, [stepKey, tab, page, pageSize, debouncedQuery, filters.values, showIssueTab, issuesInPending, extraTab?.key]);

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
  const isIssueTab = tab === "issues";
  const isWorkTab = tab === "pending" || isIssueTab;
  const cur = result.page || 1;
  const shown = rows;
  const assignmentPage = STEP_PAGE[stepKey];
  const canBulk = useCanAssign(assignmentPage);
  // Report Issue exists on every step after Document Verification; ticking rows offers it (and Assign).
  const hasReport = stepKey !== "nameCheck" && stepKey !== "documentReceive";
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
    const j = await res.json();
    if (!res.ok) return j.error;
    setModal(null);
    notify(
      options?.action === "file-ready"
        ? "File ready. Assign the case to a different employee for submission."
        : options?.action === "return-file"
        ? "File returned for preparation."
        : j.stage === stepKey
        ? `Saved on hold. The case stays in ${isIssueTab ? "Issue data" : "Pending"}.`
        : stepKey === "siteSurvey" && j.steps?.siteSurvey?.status === "done" && j.stage !== "siteSurvey" && j.stage !== "done"
        ? `Survey completed. The case continues at ${STAGE_LABEL[j.stage]}.`
        : `Submitted. Moved to ${STAGE_LABEL[j.stage]}.`
    );
    load();
    return null;
  }

  // Report an issue: the case goes back to Document Verification & Name Check.
  async function reportIssue(data) {
    let ok = 0;
    let firstError = "";
    for (const row of issueRows) {
      const res = await fetch(`/api/cases/${row.id}/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) ok++;
      else firstError ||= (await res.json()).error;
    }
    if (ok === 0) return firstError || "Could not report the issue";
    const failed = issueRows.length - ok;
    setIssueRows(null);
    sel.clear();
    notify(
      `Issue reported for ${ok} case${ok > 1 ? "s" : ""}. Moved to ${STAGE_LABEL.documentReceive}.${failed ? ` ${failed} failed: ${firstError}` : ""}`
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

  const pageCols = columns.flat(3).filter((c) => c && !IDENTITY.has(c.label));
  const histCols = tab === "history" ? historyColumns.flat(3).filter(Boolean) : [];
  const colCount = (isWorkTab ? 1 : 0) + 1 + 3 + pageCols.length + histCols.length + 4 + (tab === "history" ? 2 : 0);
  const pinCustomer = isWorkTab ? T.PIN_AFTER_ACTION : T.PIN_FIRST;
  // The eye (Details) column sits right after Action, so Customer is pinned after it.
  const detailsLeft = isWorkTab ? 104 : 0;
  const customerStyle = { left: detailsLeft + DETAILS_W };
  const statusPill = (r) => {
    const e = entry(r);
    const sch = r.schedule?.[stepKey];
    if (isWorkTab && pendingStatus) return pendingStatus(r);
    return tab === "history" ? (
      e?.status === "hold" ? <Pill color="red">Sent back</Pill> : <Pill color="green">Completed</Pill>
    ) : e?.status === "hold" && !(sch?.timestamp && e.submittedAt && sch.timestamp > e.submittedAt) ? (
      <Pill color="red">{stepKey === "documentReceive" ? "Need correction" : "On hold"}</Pill>
    ) : (
      <Pill color="amber">Pending</Pill>
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className={headerAction ? "flex flex-wrap items-end justify-between gap-4" : undefined}>
        <div>
          <h1 className={T.PAGE_TITLE}>{title}</h1>
          <p className={T.PAGE_SUB}>{subtitle}</p>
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
              {count !== null && <span className={T.tabCount(tab === k)}>{count}</span>}
            </button>
          ))}
        </div>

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
          <InlineFilters defs={filterDefs} filters={filters} options={result.filterOptions} searchOptions={searchFilterOptions} />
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
                <th className={T.TH}>Case ID</th>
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
                  const pinBg = picked ? T.PIN_BG_SELECTED : T.PIN_BG;
                  const who = stepKey === "siteSurvey" && tab === "pending" && r.surveyAssigneesLabel != null ? { ...r, assigneesLabel: r.surveyAssigneesLabel, defaultAssigneesLabel: r.surveyDefaultAssigneesLabel, assigneesAuto: r.surveyAssigneesAuto, assigneesDefault: r.surveyAssigneesDefault, assignedBy: r.surveyAssignedBy, assignedAt: r.surveyAssignedAt } : r;
                  return (
                    <tr key={r.id} className={picked ? T.ROW_SELECTED : T.ROW}>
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
                        <CustomerCell row={r} />
                      </td>
                      <td className={T.TD}>
                        <AssigneeCell row={who} />
                      </td>
                      <td className={`${T.TD} ${T.MONO}`}>{r.id}</td>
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
                const who = stepKey === "siteSurvey" && tab === "pending" && r.surveyAssigneesLabel != null ? { ...r, assigneesLabel: r.surveyAssigneesLabel, defaultAssigneesLabel: r.surveyDefaultAssigneesLabel, assigneesAuto: r.surveyAssigneesAuto, assigneesDefault: r.surveyAssigneesDefault, assignedBy: r.surveyAssignedBy, assignedAt: r.surveyAssignedAt } : r;
                const field = (c) => ({ label: c.label, value: c.cell(r) ?? EMPTY, num: c.num, mono: c.mono, tone: c.tone });
                return (
                  <MobileCard
                    key={r.id}
                    selected={picked}
                    checkbox={isWorkTab && showBoxes ? <RowBox sel={sel} row={r} /> : null}
                    title={<CustomerCell row={r} />}
                    sub={<><span className={T.MONO}>{r.id}</span>{sch?.timestamp ? <> · <DateCell value={sch.timestamp} /></> : null}</>}
                    badge={statusPill(r)}
                    fields={[
                      ...pageCols.map(field),
                      ...histCols.map(field),
                      { label: "Assigned To", value: <AssigneeCell row={who} /> },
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
        maxWidth={modalWidth}
        bodyClass={modalBodyClass}
      >
        {modal && !modal.readOnly && <PortalCheck key={`portal-${modal.row.id}`} row={modal.row} />}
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
            onSubmit={reportIssue}
            onCancel={() => setIssueRows(null)}
          />
        )}
      </Modal>

      <DetailsModal
        open={!!details}
        onClose={() => setDetails(null)}
        title="Case details"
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
