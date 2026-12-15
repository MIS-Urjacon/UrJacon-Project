"use client";
import { useEffect, useState } from "react";
import { FolderOpen, Search } from "lucide-react";
import * as T from "@/components/tableStyles";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { Pill } from "@/components/ui";
import CustomerDocumentsModal from "@/components/steps/CustomerDocumentsModal";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// Customer Documents (sidebar > Information): find a customer, then see, download (one by one or as one ZIP) and print every file
// uploaded for that customer on any page. Only files that were uploaded are listed, and a new upload shows up here by itself.
const th = T.TH;
const td = T.TD;
const EMPTY = { rows: [], total: 0, page: 1, pages: 1 };

export default function CustomerDocumentsPage() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [open, setOpen] = useState(null); // the customer whose documents are open
  const debounced = useDebouncedValue(q);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (debounced) params.set("q", debounced);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search / page starts a new request
    setLoading(true);
    setError("");
    fetch(`/api/customer-documents?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not load the customers (error ${r.status})`);
        setData(j);
        setLoading(false);
      })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setData(EMPTY); setLoading(false); } });
    return () => controller.abort();
  }, [page, pageSize, debounced]);

  const view = (r) => (
    <button type="button" onClick={() => setOpen(r)} disabled={!r.documentCount} className={`${T.ROW_BUTTON} disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700`}>
      <FolderOpen size={14} /> View
    </button>
  );
  const count = (r) => (r.documentCount ? <Pill color="blue">{r.documentCount} {r.documentCount === 1 ? "file" : "files"}</Pill> : <span className="text-slate-400">No files</span>);

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <h1 className={T.PAGE_TITLE}>Customer Documents</h1>
        <p className={T.PAGE_SUB}>Every file uploaded for a customer, in one place. Search the customer, open View to see, download or print the documents. Only files that were uploaded are shown, and a new upload appears here by itself.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className={T.CARD}>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input placeholder="Search" aria-label="Search customer, BP SC number, mobile, village or case ID" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
          </div>
          <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "customer" : "customers"}</div>
        </div>

        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead>
              <tr>
                <th className={`${th} ${T.PIN_FIRST} ${T.PIN_EDGE} ${T.PIN_PAD} z-30`}>Customer</th>
                <th className={th}>Case ID</th>
                <th className={th}>BP SC Number</th>
                <th className={th}>Mobile</th>
                <th className={th}>Village</th>
                <th className={th}>Current page</th>
                <th className={th}>Documents</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}><td colSpan={8} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>
              ))}
              {!loading && data.rows.map((r) => (
                <tr key={r.id} className={T.ROW}>
                  <td className={`${td} ${T.PIN_FIRST} ${T.PIN_EDGE} ${T.PIN_PAD} z-10 ${T.PIN_BG}`}><span className="px-2 font-medium text-slate-900">{r.customerName || "—"}</span></td>
                  <td className={`${td} ${T.MONO}`}>{r.id}</td>
                  <td className={`${td} ${T.MONO}`}>{r.bpScNumber || "—"}</td>
                  <td className={td}>{r.mobile || "—"}</td>
                  <td className={td}>{r.village || "—"}</td>
                  <td className={td}>{r.stageLabel || "—"}</td>
                  <td className={td}>{count(r)}</td>
                  <td className={td}>{view(r)}</td>
                </tr>
              ))}
              {!loading && !data.rows.length && (
                <tr><td colSpan={8} className="px-4 py-16 text-center text-sm text-slate-500">{error ? "Nothing to show." : "No customer found."}</td></tr>
              )}
            </tbody>
          </table>

          {loading ? <MobileCardSkeleton /> : (
            <MobileCardList>
              {data.rows.map((r) => (
                <MobileCard
                  key={r.id}
                  title={<span className="font-medium text-slate-900">{r.customerName || "—"}</span>}
                  sub={`${r.id}${r.bpScNumber ? ` · ${r.bpScNumber}` : ""}`}
                  badge={count(r)}
                  fields={[
                    { label: "Mobile", value: r.mobile || "—" },
                    { label: "Village", value: r.village || "—" },
                    { label: "Current page", value: r.stageLabel || "—" },
                  ]}
                  footer={view(r)}
                />
              ))}
              {!data.rows.length && <div className="px-4 py-12 text-center text-sm text-slate-500">No customer found.</div>}
            </MobileCardList>
          )}
        </div>
        <TablePagination page={data.page} pages={data.pages} pageSize={pageSize} total={data.total} noun="customers" onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
      </div>

      <CustomerDocumentsModal row={open} onClose={() => setOpen(null)} />
    </div>
  );
}
