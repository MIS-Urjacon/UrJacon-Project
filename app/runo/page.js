"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PhoneCall, Search } from "lucide-react";
import * as T from "@/components/tableStyles";
import DropSelect from "@/components/Select";
import Modal from "@/components/Modal";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { DateCell, Pill } from "@/components/ui";
import { duration } from "@/components/dashboard/parts";
import { PERIODS } from "@/lib/dashboardPeriod";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// Runo calls in detail: each person, the numbers they called, how many times and how long. Read-only.
const DASH = <span className="text-slate-300">—</span>;
const EMPTY = { rows: [], total: 0, page: 1, pages: 1, people: [], summary: null };
const STATUS = { attended: ["green", "Attended"], notPicked: ["amber", "Not picked"], received: ["green", "Received"], missed: ["red", "Missed"] };
const VIEWS = [["numbers", "By number"], ["calls", "All calls"]];
const SELECT = "h-9 w-44 rounded-lg border border-slate-200 bg-white px-3 text-sm";

const talk = (seconds) => (seconds ? (seconds < 60 ? `${seconds}s` : duration(seconds * 1000)) : DASH);
const pill = (status) => <Pill color={STATUS[status][0]}>{STATUS[status][1]}</Pill>;
const num = (n, tone) => (n ? <span className={tone}>{n}</span> : <span className="text-slate-400">0</span>);

function record(r) {
  const id = r.caseId || r.leadId;
  if (!id) return DASH;
  return <Link href={`${r.caseId ? "/case-timeline?case=" : "/call-tracker?q="}${encodeURIComponent(id)}`} className="font-mono text-[12.5px] text-slate-700 hover:text-brand-dark hover:underline">{id}</Link>;
}

const phone = (r) => (r.phone ? <a href={`tel:${r.phone}`} className="font-mono text-[12.5px] text-slate-700 hover:text-brand-dark">{r.phone}</a> : DASH);
const recording = (r) => (r.recording ? <a href={r.recording} target="_blank" rel="noreferrer" className="font-medium text-brand-dark hover:underline">Play</a> : DASH);

export default function RunoPage() {
  const [view, setView] = useState("numbers");
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState("all");
  const [person, setPerson] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [open, setOpen] = useState(null); // the number whose calls are shown
  const [history, setHistory] = useState(null);
  const term = useDebouncedValue(q);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ view, period, page: String(page), pageSize: String(pageSize) });
    if (term) params.set("q", term);
    if (person) params.set("person", person);
    if (status) params.set("status", status);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new view / filter / page starts a new request
    setLoading(true);
    setError("");
    fetch(`/api/runo/calls?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? "Could not load the calls"); return j; })
      .then((j) => { setData(j); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setData(EMPTY); setLoading(false); } });
    return () => controller.abort();
  }, [view, period, person, status, term, page, pageSize]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch(`/api/runo/calls?number=${encodeURIComponent(open.number)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? "Could not load the calls"); return j; })
      .then(setHistory)
      .catch((e) => { if (e.name !== "AbortError") setHistory({ calls: [], error: e.message }); });
    return () => controller.abort();
  }, [open]);

  const change = (set) => (value) => { set(value); setPage(1); };
  const openView = (key) => { if (key === view) return; setView(key); setPage(1); setData((d) => ({ ...d, rows: [], total: 0 })); };
  const show = (r) => { setHistory(null); setOpen(r); };

  // [header, cell, options]. The first column is the row's title on a phone.
  const columns = view === "numbers"
    ? [
      ["Customer", (r) => <button type="button" onClick={() => show(r)} className="text-left font-medium text-slate-900 hover:text-brand-dark hover:underline">{r.customer || r.phone || "Unknown"}</button>],
      ["Number", phone],
      ["Person", (r) => r.person],
      ["Total calls", (r) => <span className="font-medium text-slate-900">{r.calls}</span>, { num: true }],
      ["Attended", (r) => num(r.attended), { num: true }],
      ["Not picked", (r) => num(r.notPicked), { num: true }],
      ["Received", (r) => num(r.received), { num: true }],
      ["Missed", (r) => num(r.missed, "font-medium text-rose-600"), { num: true }],
      ["Talk time", (r) => talk(r.talk), { num: true }],
      ["Last call", (r) => <DateCell value={r.lastAt} />],
      ["Last status", (r) => pill(r.lastStatus)],
      ["Lead / Case", record],
    ]
    : [
      ["Customer", (r) => <span className="font-medium text-slate-900">{r.customer || r.phone || "Unknown"}</span>],
      ["Number", phone],
      ["Person", (r) => r.person],
      ["Date and time", (r) => <DateCell value={r.at} />],
      ["Status", (r) => pill(r.status)],
      ["Duration", (r) => talk(r.seconds), { num: true }],
      ["Recording", recording],
      ["Lead / Case", record],
    ];
  const summary = data.summary;
  const filtered = term || person || status || period !== "all";

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <h1 className={T.PAGE_TITLE}>Runo Calls</h1>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className={T.CARD}>
        <div className={T.TABS} role="tablist">
          {VIEWS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={view === key} className={T.tabClass(view === key)} onClick={() => openView(key)}>{label}</button>
          ))}
        </div>
        <div className={T.TOOLBAR}>
          <div className="flex flex-wrap items-center gap-3 max-md:w-full">
            <div className={T.SEARCH}>
              <Search size={16} />
              <input placeholder="Search number or name" aria-label="Search calls" value={q} onChange={(e) => change(setQ)(e.target.value)} className={T.SEARCH_INPUT} />
            </div>
            <DropSelect variant="dropdown" aria-label="Person" menuMinWidth={220} className={SELECT} value={person} onChange={(e) => change(setPerson)(e.target.value)}>
              <option value="">All persons</option>{data.people.map((p) => <option key={p.name} value={p.name}>{p.name} ({p.calls})</option>)}
            </DropSelect>
            <DropSelect variant="dropdown" aria-label="Call status" menuMinWidth={180} className={SELECT} value={status} onChange={(e) => change(setStatus)(e.target.value)}>
              <option value="">All statuses</option>{Object.entries(STATUS).map(([key, [, label]]) => <option key={key} value={key}>{label}</option>)}
            </DropSelect>
            <DropSelect variant="dropdown" aria-label="Period" menuMinWidth={180} className={SELECT} value={period} onChange={(e) => change(setPeriod)(e.target.value)}>
              <option value="all">All time</option>{PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </DropSelect>
          </div>
          {summary && (
            <div className="text-sm text-slate-500">
              <b className="font-medium text-slate-900">{summary.calls}</b> calls · <b className="font-medium text-slate-900">{summary.numbers}</b> numbers · talked to <b className="font-medium text-slate-900">{summary.talked}</b> · talk time <b className="font-medium text-slate-900">{summary.talk ? talk(summary.talk) : "0m"}</b>
            </div>
          )}
        </div>
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead><tr>{columns.map(([h, , o]) => <th key={h} className={`${T.TH} ${o?.num ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={columns.length} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>)}
              {!loading && data.rows.map((r) => (
                <tr key={r.id} className={T.ROW}>
                  {columns.map(([h, cell, o]) => <td key={h} className={`${T.TD} ${o?.num ? T.NUM : ""}`}>{cell(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <MobileCardSkeleton />}
          {!loading && data.rows.length > 0 && (
            <MobileCardList>
              {data.rows.map((r) => <MobileCard key={r.id} title={columns[0][1](r)} fields={columns.slice(1).map(([label, cell]) => ({ label, value: cell(r) }))} />)}
            </MobileCardList>
          )}
          {!loading && !error && data.rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <PhoneCall size={24} />
              <div className="text-sm font-medium text-slate-700">{filtered ? "No matches" : "No call from Runo yet"}</div>
            </div>
          )}
        </div>
        <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="rows" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </div>
      {open && (
        <Modal open onClose={() => setOpen(null)} title={open.customer || open.phone || "Unknown"} subtitle={open.customer ? open.phone : ""} maxWidth="max-w-3xl">
          {!history ? <div className="skeleton h-24 w-full" /> : history.error ? <p className="text-sm text-rose-600">{history.error}</p> : (
            <ul className="divide-y divide-slate-100">
              {history.calls.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                  <span className="w-36"><DateCell value={c.at} /></span>
                  <span className="min-w-0 flex-1 text-slate-700">{c.person}</span>
                  {pill(c.status)}
                  <span className="w-16 text-right tabular-nums text-slate-600">{talk(c.seconds)}</span>
                  {c.recording && recording(c)}
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
