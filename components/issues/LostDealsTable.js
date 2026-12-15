"use client";

import { useEffect, useState } from "react";
import { Search, Inbox } from "lucide-react";
import * as T from "@/components/tableStyles";
import TablePagination from "@/components/TablePagination";
import { DateCell } from "@/components/ui";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const th = T.TH;
const td = T.TD;
const EMPTY = <span className="text-slate-300">—</span>;

// Issues & Problems > Lost Deals: cases whose deal was rejected (Reject Deal). Read only.
export default function LostDealsTable({ reload }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const debounced = useDebouncedValue(q);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (debounced) params.set("q", debounced);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search / page starts a new request
    setLoading(true);
    fetch(`/api/issue-tracker/lost-deals?${params}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { rows: [], total: 0, page: 1, pages: 1 }))
      .then((j) => { setData(j); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
  }, [page, pageSize, debounced, reload]);

  return (
    <>
      <div className={T.TOOLBAR}>
        <div className={T.SEARCH}>
          <Search size={16} />
          <input placeholder="Search" aria-label="Search lost deals" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
        </div>
        <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "deal" : "deals"}</div>
      </div>
      <div className={T.TABLE_WRAP}>
        <table className={T.TABLE}>
          <thead>
            <tr>
              {["Customer", "Case ID", "BP SC Number", "Mobile", "Village", "State", "Branch", "Dealer", "Rejected from", "Reason", "Rejected by", "Rejected on"].map((h) => <th key={h} className={th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={12} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>)}
            {!loading && data.rows.map((r) => (
              <tr key={r.id} className={T.ROW}>
                <td className={`${td} font-medium text-slate-900`}>{r.customerName || EMPTY}</td>
                <td className={`${td} ${T.MONO}`}>{r.id}</td>
                <td className={`${td} ${T.MONO}`}>{r.bpScNumber || EMPTY}</td>
                <td className={td}>{r.mobile || EMPTY}</td>
                <td className={td}>{r.village || EMPTY}</td>
                <td className={td}>{r.state || EMPTY}</td>
                <td className={td}>{r.branch || EMPTY}</td>
                <td className={td}>{r.dealer || EMPTY}</td>
                <td className={td}>{r.fromLabel || EMPTY}</td>
                <td className={td}><span className="block max-w-[260px] truncate" title={r.reason}>{r.reason || EMPTY}</span></td>
                <td className={td}>{r.rejectedBy || EMPTY}</td>
                <td className={td}><DateCell value={r.rejectedAt} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && data.rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
            <Inbox size={24} />
            <div className="text-sm font-medium text-slate-700">{q ? "No matching deals" : "No rejected deals"}</div>
          </div>
        )}
      </div>
      <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </>
  );
}
