"use client";
import { useEffect, useState } from "react";
import { Activity, Search } from "lucide-react";
import * as T from "@/components/tableStyles";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { DateCell, Pill } from "@/components/ui";
import ReadingModal from "@/components/monitoring/ReadingModal";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// Monitoring (sidebar > Information): commissioned cases whose commissioning entry said "Wi-Fi Available = Yes". The service team adds the
// day-to-day inverter reading; cases with a problem or no recent reading come first. A notification to the service in-charge is not built yet.
const th = T.TH;
const td = T.TD;
const EMPTY = { rows: [], total: 0, page: 1, pages: 1 };
const DASH = <span className="text-slate-300">—</span>;
const TONE = { Normal: "green", "Low generation": "amber", Offline: "red", Fault: "red" };

export default function MonitoringPage() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [attention, setAttention] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [open, setOpen] = useState(null);
  const [reload, setReload] = useState(0);
  const debounced = useDebouncedValue(q);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (debounced) params.set("q", debounced);
    if (attention) params.set("attention", "1");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search / page starts a new request
    setLoading(true);
    setError("");
    fetch(`/api/monitoring?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not load Monitoring (error ${r.status})`);
        setData(j);
        setLoading(false);
      })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setData(EMPTY); setLoading(false); } });
    return () => controller.abort();
  }, [page, pageSize, debounced, attention, reload]);

  const status = (r) => (r.lastStatus ? <Pill color={TONE[r.lastStatus] ?? "gray"}>{r.lastStatus}</Pill> : <Pill color="amber">No reading yet</Pill>);
  const action = (r) => <button type="button" className={T.ROW_BUTTON} onClick={() => setOpen(r)}><Activity size={14} /> Readings</button>;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <h1 className={T.PAGE_TITLE}>Monitoring</h1>
        <p className={T.PAGE_SUB}>Commissioned cases where the inverter has Wi-Fi. Add the day-to-day inverter reading; cases with a problem or no recent reading are listed first.</p>
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className={T.CARD}>
        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input placeholder="Search" aria-label="Search monitoring" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
          </div>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-[var(--color-brand)]" checked={attention} onChange={(e) => { setAttention(e.target.checked); setPage(1); }} /> Needs attention only
            </label>
            <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "case" : "cases"}</div>
          </div>
        </div>
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead>
              <tr>{["Action", "Customer", "Case ID", "BP SC Number", "Village", "Inverter company", "Inverter ID", "Rating (kW)", "Commissioned on", "Last reading", "Last generation (kWh)", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={12} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>)}
              {!loading && data.rows.map((r) => (
                <tr key={r.id} className={T.ROW}>
                  <td className={td}>{action(r)}</td>
                  <td className={`${td} font-medium text-slate-900`}>{r.customerName || DASH}</td>
                  <td className={`${td} ${T.MONO}`}>{r.id}</td>
                  <td className={`${td} ${T.MONO}`}>{r.bpScNumber || DASH}</td>
                  <td className={td}>{r.village || DASH}</td>
                  <td className={td}>{r.company || DASH}</td>
                  <td className={`${td} ${T.MONO}`}>{r.inverterId || DASH}</td>
                  <td className={td}>{r.rating || DASH}</td>
                  <td className={td}><DateCell value={r.commissionedAt} /></td>
                  <td className={td}>{r.lastDate || DASH}</td>
                  <td className={`${td} tabular-nums`}>{r.lastKwh ?? DASH}</td>
                  <td className={td}>{status(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <MobileCardSkeleton />}
          {!loading && data.rows.length > 0 && (
            <MobileCardList>
              {data.rows.map((r) => (
                <MobileCard
                  key={r.id}
                  title={<span className="font-medium text-slate-900">{r.customerName || "—"}</span>}
                  sub={<span className={T.MONO}>{r.id}</span>}
                  badge={status(r)}
                  fields={[
                    { label: "BP SC Number", value: r.bpScNumber || DASH, mono: true },
                    { label: "Inverter company", value: r.company || DASH },
                    { label: "Inverter ID", value: r.inverterId || DASH, mono: true },
                    { label: "Rating (kW)", value: r.rating || DASH },
                    { label: "Last reading", value: r.lastDate || DASH },
                    { label: "Last generation (kWh)", value: r.lastKwh ?? DASH },
                  ]}
                  footer={<button type="button" className={`${T.ROW_BUTTON} h-9 flex-1`} onClick={() => setOpen(r)}>Readings</button>}
                />
              ))}
            </MobileCardList>
          )}
          {!loading && !error && data.rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <Activity size={24} />
              <div className="text-sm font-medium text-slate-700">{q || attention ? "No matching cases" : "No commissioned case with Wi-Fi yet"}</div>
            </div>
          )}
        </div>
        <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="cases" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </div>
      {open && <ReadingModal row={open} onClose={() => setOpen(null)} onSaved={() => setReload((n) => n + 1)} />}
    </div>
  );
}
