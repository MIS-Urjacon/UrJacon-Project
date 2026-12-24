"use client";

import { useEffect, useState } from "react";
import { Search, Inbox, Undo2 } from "lucide-react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui";
import * as T from "@/components/tableStyles";
import TablePagination from "@/components/TablePagination";
import { DateCell } from "@/components/ui";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const th = T.TH;
const td = T.TD;
const EMPTY = <span className="text-slate-300">—</span>;

// Issues & Problems > Lost Deals: cases whose deal was rejected (Reject Deal). **Undo** (one row, or the ticked rows) sends the case back to the
// page it was rejected from (POST /api/issue-tracker/lost-deals/restore); the tab is shown only to the people who can reject a deal.
export default function LostDealsTable({ reload, onRestored, onReport }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const debounced = useDebouncedValue(q);
  const [picked, setPicked] = useState([]); // ticked case ids (this page)
  const [confirm, setConfirm] = useState(null); // case ids waiting for the Undo confirmation
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);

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
  }, [page, pageSize, debounced, reload, again]);

  const allPicked = data.rows.length > 0 && data.rows.every((r) => picked.includes(r.id));
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function restore() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/issue-tracker/lost-deals/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: confirm }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error ?? `Could not restore (error ${res.status})`);
    const done = j.restored?.length ?? 0;
    const failed = j.failed ?? [];
    setConfirm(null);
    setPicked([]);
    setAgain((n) => n + 1);
    onRestored?.(`${done} deal${done === 1 ? "" : "s"} restored to the page they were rejected from.${failed.length ? ` ${failed.length} not restored: ${failed[0].error}` : ""}`);
  }

  return (
    <>
      <div className={T.TOOLBAR}>
        <div className={T.SEARCH}>
          <Search size={16} />
          <input placeholder="Search" aria-label="Search lost deals" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "deal" : "deals"}</div>
          {picked.length > 0 && (
            <button type="button" onClick={() => { setError(""); setConfirm(picked); }} className={T.TOOL_BUTTON}><Undo2 size={15} /> Undo ({picked.length})</button>
          )}
        </div>
      </div>
      <div className={T.TABLE_WRAP}>
        <table className={T.TABLE}>
          <thead>
            <tr>
              <th className={`${th} w-10`}><input type="checkbox" aria-label="Select all" checked={allPicked} onChange={() => setPicked(allPicked ? picked.filter((id) => !data.rows.some((r) => r.id === id)) : [...new Set([...picked, ...data.rows.map((r) => r.id)])])} /></th>
              <th className={th}>Action</th>
              {["Customer", "Case ID", "BP SC Number", "Mobile", "Village", "State", "Branch", "Dealer", "Rejected from", "Reason", "Rejected by", "Rejected on"].map((h) => <th key={h} className={th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={14} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>)}
            {!loading && data.rows.map((r) => (
              <tr key={r.id} className={T.ROW}>
                <td className={td}><input type="checkbox" aria-label={`Select ${r.id}`} checked={picked.includes(r.id)} onChange={() => toggle(r.id)} /></td>
                <td className={td}><button type="button" className={T.ROW_BUTTON} onClick={() => { setError(""); setConfirm([r.id]); }}>Undo</button> <button type="button" className={T.ROW_BUTTON} disabled={!r.bpScNumber} title={r.bpScNumber ? "Report issue" : "This case has no BP SC Number"} onClick={() => onReport?.(r.bpScNumber)}>Report issue</button></td>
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
      <Modal open={!!confirm} onClose={() => !busy && setConfirm(null)} title="Undo Reject Deal" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {confirm?.length === 1 ? <>Case <b className="font-mono text-slate-800">{confirm[0]}</b> goes</> : <><b className="text-slate-800">{confirm?.length}</b> cases go</>} back to the page {confirm?.length === 1 ? "it" : "each"} was rejected from and appear{confirm?.length === 1 ? "s" : ""} in that page&apos;s Pending list again. Their data is not changed. The issues that the rejection closed stay closed.
          </p>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setConfirm(null)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
            <Button type="button" onClick={restore} disabled={busy}>{busy ? "Restoring..." : "Yes, undo"}</Button>
          </div>
        </div>
      </Modal>
      <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </>
  );
}
