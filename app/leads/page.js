"use client";

import { useEffect, useState } from "react";
import { Eye, Plus, Search, Upload } from "lucide-react";
import LeadForm from "@/components/leads/LeadForm";
import ImportDialog from "@/components/leads/ImportDialog";
import Modal from "@/components/Modal";
import { BulkAssign, RowBox, SelectAllBox, useCanAssign, useSelection } from "@/components/BulkAssign";
import { Button, Pill, Toast } from "@/components/ui";
import LeadTable, { ASSIGN_COLUMNS, LEAD_ID, leadTail, clip, text } from "@/components/leads/LeadTable";
import * as T from "@/components/tableStyles";
import { leadStageLabel } from "@/lib/leadConstants";
import { fetchFilterOptions, InlineFilters, useTableFilters } from "@/components/TableFilters";
import { LEAD_FILTERS } from "@/components/leadFilters";
import TablePagination from "@/components/TablePagination";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useMe } from "@/lib/useMe";
import { canImportLeads } from "@/lib/access";

const TABS = [["open", "Open"], ["converted", "Converted"], ["lost", "Lost"]];
// Status replaces the open-lead Stage on this page: a converted or lost lead shows that instead.
const statusPill = (lead) => (lead.status === "converted" ? <Pill color="green">Converted</Pill> : lead.status === "lost" ? <Pill color="red">Lost</Pill> : <Pill color="blue">{leadStageLabel(lead) ?? "Open"}</Pill>);
const COLUMNS = [
  ...ASSIGN_COLUMNS,
  ...LEAD_ID,
  { key: "brand", label: "Brand", render: (lead) => text(lead.brand) },
  ...leadTail(leadStageLabel).map((c) => (c.key === "stage" ? { ...c, label: "Stage / Status", render: statusPill } : c)),
  { key: "caseId", label: "Case ID", mono: true, render: (lead) => text(lead.convertedCaseId) },
  { key: "lostReason", label: "Lost Reason", render: (lead) => clip(lead.lostReason) },
];
export default function LeadsPage() {
  const me = useMe();
  const canImport = canImportLeads(me); // Excel import is a separate permission (Settings > Users)
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState({ total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("open");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [modal, setModal] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [details, setDetails] = useState(null); // lead whose every table column is shown
  const [toast, setToast] = useState("");
  const filters = useTableFilters(LEAD_FILTERS, () => setPage(1));
  const debouncedQuery = useDebouncedValue(query);
  // The top-bar search opens a page with ?q=<customer>: start the page's own search with it.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("q");
    if (preset) setQuery(preset);
  }, []);

  function requestParams() {
    const params = new URLSearchParams({ paginate: "1", view: "leads", tab, page: String(page), pageSize: String(pageSize) });
    if (debouncedQuery) params.set("q", debouncedQuery);
    Object.entries(filters.values).forEach(([key, value]) => { if (value) params.set(`filter.${key}`, value); });
    return params;
  }

  function searchFilterOptions(key, term, signal) {
    return fetchFilterOptions("/api/leads", requestParams(), key, term, signal);
  }

  async function load(options = {}) {
    const params = requestParams();
    const response = await fetch(`/api/leads?${params}`, { cache: "no-store", signal: options.signal });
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
  }, [tab, page, pageSize, debouncedQuery, filters.values]);

  const currentPage = result.page || 1;
  const shown = rows;
  const canBulk = useCanAssign("leads");
  const sel = useSelection(tab === "open" ? shown : []);

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 3500);
  }

  async function addLead(data) {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return result.error ?? `Could not save the lead (server error ${response.status})`;
    setAddOpen(false);
    setTab("open");
    notify(`${result.id} added to the lead pipeline.`);
    load();
    return null;
  }

  async function updateLead(data) {
    const action = data.action;
    const response = await fetch(`/api/leads/${modal.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, action }),
    });
    const result = await response.json();
    if (!response.ok) return result.error;

    setModal(null);
    setTab(result.status);
    notify(action === "lost" ? "Lead marked as lost." : action === "reopen" ? "Lead reopened." : "Lead updated.");
    load();
    return null;
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={T.PAGE_TITLE}>Lead Management</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canImport && <Button variant="ghost" onClick={() => setImportOpen(true)}><Upload size={16} /> Import</Button>}
          <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add lead</Button>
        </div>
      </div>

      <section className={T.CARD}>
        <div className={T.TABS}>
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => { setTab(key); setPage(1); }} className={T.tabClass(tab === key)}>
              {label}
              <span className={T.tabCount(tab === key)}>{result.counts?.[key] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input className={T.SEARCH_INPUT} placeholder="Search" aria-label="Search name, mobile, village, lead ID" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
          </div>
          <InlineFilters defs={LEAD_FILTERS} filters={filters} options={result.filterOptions} searchOptions={searchFilterOptions} />
          <div className="flex items-center gap-3">
            <div className="text-sm tabular-nums text-slate-500">{result.total} {result.total === 1 ? "lead" : "leads"}</div>
            {canBulk && <BulkAssign type="lead" page="leads" sel={sel} onDone={(message) => { sel.clear(); notify(message); load(); }} />}
          </div>
        </div>
        <LeadTable
          rows={shown}
          loading={loading}
          columns={COLUMNS}
          isPicked={(lead) => tab === "open" && sel.isChecked(lead.id)}
          actionHeader={<>{canBulk && tab === "open" && <SelectAllBox sel={sel} />}Action</>}
          renderDetails={(lead) => <button onClick={() => setDetails(lead)} aria-label={`Details of ${lead.customerName}`} title="All details" className={T.ROW_BUTTON}><Eye size={14} /></button>}
          renderAction={(lead) => (
            <>
              {canBulk && lead.status === "open" && <RowBox sel={sel} row={lead} />}
              <button onClick={() => setModal(lead)} className={T.ROW_BUTTON}>{lead.status === "converted" ? "View" : "Update"}</button>
            </>
          )}
          empty={filters.count || query ? ["No matching leads", "Change or clear the search and filters"] : [`No ${tab} leads`, tab === "open" ? "Add a lead to start the pipeline" : `No leads have been ${tab} yet`]}
        />
        <TablePagination page={currentPage} pages={result.pages || 1} pageSize={pageSize} total={result.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </section>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add new lead" subtitle="Create the first record in the customer journey." maxWidth="max-w-5xl">
        {addOpen && <LeadForm onSubmit={addLead} onCancel={() => setAddOpen(false)} />}
      </Modal>
      <Modal open={!!details} onClose={() => setDetails(null)} title="Lead details" subtitle={details ? `${details.customerName} · ${details.id}` : ""} maxWidth="max-w-3xl">
        {details && (
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {[{ key: "customer", label: "Customer", render: (l) => text(l.customerName) }, ...COLUMNS].map((c) => (
              <div key={c.key} className="min-w-0">
                <dt className="text-xs text-slate-500">{c.label}</dt>
                <dd className={`mt-0.5 break-words text-sm text-slate-800 ${c.mono ? "font-mono" : ""}`}>{c.render(details) ?? "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import" subtitle="Choose what you are importing" maxWidth="max-w-4xl">
        {importOpen && <ImportDialog onClose={() => setImportOpen(false)} onDone={() => load().catch(() => {})} />}
      </Modal>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.status === "converted" ? "Lead details" : "Update lead"} subtitle={modal ? `${modal.customerName} · ${modal.id}` : ""} maxWidth="max-w-5xl">
        {modal && <LeadForm key={`${modal.id}-${modal.updatedAt}`} lead={modal} readOnly={modal.status === "converted"} onSubmit={updateLead} onCancel={() => setModal(null)} />}
      </Modal>
      <Toast message={toast} />
    </div>
  );
}
