"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ClipboardCheck, Eye, FilePlus, PencilLine, Search } from "lucide-react";
import IssueReportForm from "@/components/steps/IssueReportForm";
import Modal from "@/components/Modal";
import AssignDialog from "@/components/AssignDialog";
import { useMe } from "@/lib/useMe";
import { canAssign, canManagePageAssignment, assigneeIdsForPage } from "@/lib/assign";
import { Button, Pill, Toast } from "@/components/ui";
import LeadTable, { ASSIGN_COLUMNS, LEAD_ID, ISSUE_COLUMNS, leadTail } from "@/components/leads/LeadTable";
import * as T from "@/components/tableStyles";
import { leadStageLabel } from "@/lib/leadConstants";
import { fetchFilterOptions, InlineFilters, useTableFilters } from "@/components/TableFilters";
import { pipelineFilters } from "@/components/leadFilters";
import TablePagination from "@/components/TablePagination";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { DetailsButton, DetailsModal } from "@/components/RowDetails";
import QuotationForm from "@/components/leads/QuotationForm";

const EMPTY_COLUMNS = [];
// Lead Tracker Pending: a lead already worked on stays in the same list, after the others, marked here.
const SUBMITTED_COLUMN = { key: "submitted", label: "Submitted", render: (lead) => (lead.submitted ? <Pill color="green">Yes</Pill> : <Pill color="gray">No</Pill>) };
const SUBMITTED_OPTIONS = ["Submitted", "Not submitted"]; // the filter's choices; the server reads filter.submitted

export default function LeadPipelinePage({ title, subtitle, pageSlug, Form, modalTitle, historyFilter, historyColumns = EMPTY_COLUMNS, extraColumns = EMPTY_COLUMNS, selectable = false, PendingView, stageLabel = leadStageLabel, canRevise, canNewQuote = false }) {
  const assignmentPage = pageSlug ?? (title === "Lead Tracker" ? "call-tracker" : title === "Quotation Sent" ? "quotation" : "");
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState({ total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(""); // the server could not answer: say so instead of "No pending records"
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null);
  const [revising, setRevising] = useState(null); // History > Revise
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState("pending");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const submittedFilter = assignmentPage === "call-tracker" && tab === "pending";
  const filterDefs = useMemo(() => [
    ...pipelineFilters(tab === "history" ? [...extraColumns, ...historyColumns] : extraColumns),
    ...(submittedFilter ? [{ key: "submitted", label: "All leads", get: (row) => (row.submitted ? SUBMITTED_OPTIONS[0] : SUBMITTED_OPTIONS[1]) }] : []),
  ], [tab, extraColumns, historyColumns, submittedFilter]);
  const filters = useTableFilters(filterDefs, () => setPage(1));
  const debouncedQuery = useDebouncedValue(query);
  // The top-bar search opens a page with ?q=<customer>: start the page's own search with it.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("q");
    if (preset) setQuery(preset);
  }, []);
  const me = useMe();
  const canDelegate = canManagePageAssignment(me, assignmentPage);
  const [assignOpen, setAssignOpen] = useState(false);
  const [issueRows, setIssueRows] = useState(null); // leads whose issue is being reported
  const [details, setDetails] = useState(null); // lead whose every column is shown (eye icon)
  const [quoteLead, setQuoteLead] = useState(null); // Lead Tracker > Ask for quotation: the lead a quotation is being made for
  const checkable = selectable || tab === "pending"; // ticks offer Report Issue (and Assign for admin / management)
  const [selectedIds, setSelectedIds] = useState([]); // selectable pages: tick rows, then Submit

  function requestParams() {
    const params = new URLSearchParams({ paginate: "1", view: assignmentPage, tab, page: String(page), pageSize: String(pageSize) });
    if (debouncedQuery) params.set("q", debouncedQuery);
    Object.entries(filters.values).forEach(([key, value]) => { if (value) params.set(`filter.${key}`, value); });
    return params;
  }

  function searchFilterOptions(key, term, signal) {
    if (key === "submitted") return Promise.resolve(SUBMITTED_OPTIONS.filter((option) => option.toLowerCase().includes(term.toLowerCase())));
    return fetchFilterOptions("/api/leads", requestParams(), key, term, signal);
  }

  async function load(options = {}) {
    const params = requestParams();
    const request = () => fetch(`/api/leads?${params}`, { cache: "no-store", signal: options.signal });
    let response = await request();
    // A server error is often momentary (all database connections busy): try once more.
    if (response.status >= 500) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      response = await request();
    }
    setLoadError(response.ok ? "" : `Could not load the records (error ${response.status}). The database may be busy.`);
    const data = response.ok ? await response.json() : { rows: [], total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} };
    setRows(data.rows);
    setResult(data);
    setLoading(false);
    return data.rows;
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    load({ signal: controller.signal }).catch((error) => { if (error.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignmentPage, tab, page, pageSize, debouncedQuery, filters.values]);

  const pendingRows = tab === "pending" ? rows : [];
  const shown = rows;

  // Selected rows in table order. Submit opens them one after another.
  const selectedRows = checkable ? shown.filter((row) => selectedIds.includes(row.id)) : [];
  const allSelected = shown.length > 0 && selectedRows.length === shown.length;
  const toggleAll = (checked) => setSelectedIds(checked ? shown.map((row) => row.id) : []);
  const toggleRow = (id, checked) => setSelectedIds((current) => (checked ? [...current, id] : current.filter((value) => value !== id)));

  async function reportIssue(data) {
    let ok = 0;
    let firstError = "";
    for (const row of issueRows) {
      const res = await fetch(`/api/leads/${row.id}/issue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (res.ok) ok++;
      else firstError ||= (await res.json()).error;
    }
    if (ok === 0) return firstError || "Could not report the issue";
    const failed = issueRows.length - ok;
    setIssueRows(null);
    setSelectedIds([]);
    setToast(`Issue reported for ${ok} lead${ok > 1 ? "s" : ""}.${failed ? ` ${failed} failed: ${firstError}` : ""}`);
    setTimeout(() => setToast(""), 3500);
    load();
    return null;
  }

  function afterAssign(message) {
    setAssignOpen(false);
    setSelectedIds([]);
    setToast(message);
    setTimeout(() => setToast(""), 3500);
    load();
  }

  async function complete(message) {
    const doneId = modal?.id;
    const rest = selectedIds.filter((id) => id !== doneId);
    setModal(null);
    setSelectedIds(rest);
    setToast(message);
    setTimeout(() => setToast(""), 3500);
    const data = await load();
    const next = selectable && rest.length ? data.find((row) => row.id === rest[0] && row.status === "open") : null;
    if (next) setModal(next);
  }

  const box = "h-4 w-4 cursor-pointer rounded border-slate-300 accent-[var(--color-brand)]";
  const canReviseAny = tab === "history" && Boolean(canRevise);
  const reviseWidth = canReviseAny && canNewQuote ? "xl" : canReviseAny;
  const tableColumns = [
    ...(submittedFilter ? [SUBMITTED_COLUMN] : []),
    ...ASSIGN_COLUMNS,
    ...LEAD_ID,
    ...extraColumns,
    ...(selectable ? [] : ISSUE_COLUMNS),
    ...leadTail(stageLabel),
    ...(tab === "history" ? historyColumns : []),
  ];
  const tabButton = (key, label, count) => (
    <button type="button" onClick={() => { setTab(key); setPage(1); setSelectedIds([]); }} className={T.tabClass(tab === key)}>
      {label}
      <span className={T.tabCount(tab === key)}>{count ?? 0}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <h1 className={T.PAGE_TITLE}>{title}</h1>
      </div>
      <section className={T.CARD}>
        {historyFilter && (
          <div className={T.TABS}>
            {tabButton("pending", "Pending", result.counts?.pending)}
            {tabButton("history", "History", result.counts?.history)}
          </div>
        )}
        {PendingView && tab === "pending" ? <PendingView rows={pendingRows} loading={loading} reload={load} revising={revising} clearRevising={() => setRevising(null)} notify={(message) => { setToast(message); setTimeout(() => setToast(""), 3500); }} /> : <>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input className={T.SEARCH_INPUT} placeholder="Search" aria-label="Search name, mobile, village, lead ID" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
          </div>
          <InlineFilters defs={filterDefs} filters={filters} options={submittedFilter ? { ...result.filterOptions, submitted: SUBMITTED_OPTIONS } : result.filterOptions} searchOptions={searchFilterOptions} />
          <div className="flex items-center gap-3">
            <div className="text-sm tabular-nums text-slate-500">{result.total} {tab === "history" ? "quotations" : assignmentPage === "call-tracker" ? "leads" : "pending"}</div>
            {checkable && selectedRows.length > 0 && <button type="button" onClick={() => setIssueRows(selectedRows)} className={T.WARN_BUTTON}><AlertTriangle size={16} />Report issue{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}</button>}
            {checkable && canDelegate && (tab === "pending" || canAssign(me)) && selectedRows.length > 0 && <button type="button" onClick={() => setAssignOpen(true)} className={T.TOOL_BUTTON}>Assign{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}</button>}
            {selectable && selectedRows.length > 0 && <Button onClick={() => setModal(selectedRows[0])} className="h-9 px-3"><ClipboardCheck size={16} />Submit{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}</Button>}
          </div>
        </div>
        {loadError && (
          <div className="flex flex-wrap items-center gap-3 border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {loadError}
            <button type="button" onClick={() => { setLoading(true); load().catch(() => {}).finally(() => setLoading(false)); }} className={T.ROW_BUTTON}>Retry</button>
          </div>
        )}
        <LeadTable
          rows={shown}
          loading={loading}
          columns={tableColumns}
          wideAction={reviseWidth}
          renderDetails={(lead) => <DetailsButton onClick={() => setDetails(lead)} name={lead.customerName} />}
          isPicked={(lead) => checkable && selectedIds.includes(lead.id)}
          actionHeader={checkable ? <><input type="checkbox" aria-label="Select all" className={box} checked={allSelected} ref={(element) => { if (element) element.indeterminate = selectedRows.length > 0 && !allSelected; }} onChange={(event) => toggleAll(event.target.checked)} />{!selectable && "Action"}</> : "Action"}
          renderAction={(lead) => selectable
            ? <input type="checkbox" aria-label={`Select ${lead.customerName}`} className={box} checked={selectedIds.includes(lead.id)} onChange={(event) => toggleRow(lead.id, event.target.checked)} />
            : <>
                {checkable && <input type="checkbox" aria-label={`Select ${lead.customerName}`} className={box} checked={selectedIds.includes(lead.id)} onChange={(event) => toggleRow(lead.id, event.target.checked)} />}
                <button onClick={() => setModal(lead)} className={T.ROW_BUTTON}>{tab === "history" ? <><Eye size={14} />View</> : "Update"}</button>
                {tab === "history" && canRevise?.(lead) && (canNewQuote
                  ? <button type="button" onClick={() => { setRevising(lead); setTab("pending"); }} title="Revise" aria-label={`Revise quotation of ${lead.customerName}`} className={`${T.ROW_BUTTON} w-8 justify-center px-0! hover:border-amber-400 hover:text-amber-700`}><PencilLine size={14} /></button>
                  : <button onClick={() => { setRevising(lead); setTab("pending"); }} className={T.ROW_BUTTON}><PencilLine size={14} />Revise</button>)}
                {tab === "history" && canNewQuote && canRevise?.(lead) && <button type="button" onClick={() => { setRevising({ ...lead, newQuotation: true }); setTab("pending"); }} title="New quotation" aria-label={`New quotation for ${lead.customerName}`} className={`${T.ROW_BUTTON} w-8 justify-center px-0! border-brand/40 text-brand-dark hover:bg-brand-50`}><FilePlus size={14} /></button>}
              </>}
          empty={tab === "history" ? ["No quotation history", "Sent quotations appear here"] : ["No pending records", "Records appear here when they reach this stage"]}
        />
        </>}
        <TablePagination page={result.page || 1} pages={result.pages || 1} pageSize={pageSize} total={result.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </section>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modalTitle} subtitle={modal ? `${modal.customerName} · ${modal.id}` : ""} maxWidth="max-w-5xl">
        {modal && <Form key={`${modal.id}-${modal.updatedAt}`} row={modal} readOnly={tab === "history"} onComplete={complete} onRefresh={load} onCancel={() => setModal(null)} onAskQuotation={assignmentPage === "call-tracker" ? (lead) => { setModal(null); setQuoteLead(lead); } : undefined} />}
      </Modal>
      <Modal open={!!issueRows} onClose={() => setIssueRows(null)} title="Report Issue" subtitle={issueRows ? (issueRows.length > 1 ? `${issueRows.length} leads selected` : `${issueRows[0].customerName} · ${issueRows[0].id}`) : ""} maxWidth="max-w-2xl">
        {issueRows && <IssueReportForm key={issueRows.map((row) => row.id).join(",")} row={issueRows[0]} count={issueRows.length} stageLabel={issueRows[0].leadStage === "quotation" ? "Quotation" : "Lead Tracker"} notice={issueRows[0].leadStage === "quotation" ? "The lead goes back to Lead Tracker with these details." : "The lead stays in Lead Tracker, flagged with these details, until the next call outcome is recorded."} onSubmit={reportIssue} onCancel={() => setIssueRows(null)} />}
      </Modal>
      <Modal open={!!quoteLead} onClose={() => setQuoteLead(null)} title="Make quotation" subtitle={quoteLead ? `${quoteLead.customerName} · ${quoteLead.id}` : ""} maxWidth="max-w-7xl">
        {quoteLead && <QuotationForm key={quoteLead.id} row={quoteLead} onComplete={(message) => { setQuoteLead(null); setToast(message); setTimeout(() => setToast(""), 3500); load(); }} onRefresh={load} onCancel={() => setQuoteLead(null)} />}
      </Modal>
      <DetailsModal
        open={!!details}
        onClose={() => setDetails(null)}
        title="Lead details"
        subtitle={details ? `${details.customerName} · ${details.id}` : ""}
        items={details ? [{ label: "Customer", value: details.customerName }, ...tableColumns.map((c) => ({ label: c.label, value: c.render(details), mono: c.mono }))] : []}
      />
      <AssignDialog open={assignOpen} type="lead" page={assignmentPage} ids={selectedRows.map((row) => row.id)} current={selectedRows.length === 1 ? assigneeIdsForPage(selectedRows[0], assignmentPage) : []} onClose={() => setAssignOpen(false)} onDone={afterAssign} />
      <Toast message={toast} />
    </div>
  );
}
