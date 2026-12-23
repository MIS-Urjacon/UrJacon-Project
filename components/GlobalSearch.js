"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { History, Search, X } from "lucide-react";
import Modal from "@/components/Modal";
import CaseJourney from "@/components/CaseJourney";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// Universal search in the top bar: customer name, BP SC Number, mobile, case / lead ID. Shows how many customers match and the page each
// one is on; a page button opens that page already searching for the customer (the page reads ?q=).
const EMPTY = { q: "", cases: { total: 0, more: false, rows: [] }, leads: { total: 0, more: false, rows: [] } };

function Row({ r, onGo, onJourney }) {
  return (
    <li className="rounded-lg px-3 py-2.5 hover:bg-slate-50">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-sm font-medium text-slate-800">{r.customerName || "—"}</span>
        <span className="font-mono text-xs text-slate-500">{r.bpScNumber || r.id}</span>
        {r.bpScNumber && <span className="font-mono text-xs text-slate-400">{r.id}</span>}
      </div>
      <div className="mt-0.5 text-xs text-slate-500">
        {[r.mobile, r.village, r.state].filter(Boolean).join(" · ") || " "}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-slate-400">{r.type === "lead" ? "Lead on" : "Now at"}</span>
        {r.pages.length === 0 && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{r.stageLabel}</span>}
        {r.pages.map((p) => p.href ? (
          <Link key={p.slug} href={p.href} onClick={onGo} className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-dark hover:bg-brand-100">{p.title}</Link>
        ) : (
          <span key={p.slug} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{p.title}</span>
        ))}
        {r.type === "case" && (
          <button type="button" onClick={() => onJourney(r)} className="ml-auto inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 hover:border-brand hover:text-brand-dark">
            <History size={12} /> Timeline
          </button>
        )}
      </div>
    </li>
  );
}

export default function GlobalSearch() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [journey, setJourney] = useState(null); // the case whose Timeline popup is open
  const box = useRef(null);
  const debounced = useDebouncedValue(text.trim(), 350);
  const active = debounced.length >= 2;

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(debounced)}`, { cache: "no-store", signal: controller.signal });
        const json = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!res.ok) { setError(json.error || "Search failed"); setData(EMPTY); } else setData(json);
        setLoading(false);
      } catch (e) {
        if (e.name !== "AbortError") { setError("Search failed"); setLoading(false); }
      }
    })();
    return () => controller.abort();
  }, [debounced, active]);

  useEffect(() => {
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const shown = active ? data : EMPTY;
  const total = shown.cases.total + shown.leads.total;
  const plus = (b) => (b ? "+" : "");
  const go = () => { setOpen(false); setText(""); };
  const showJourney = (r) => { setOpen(false); setJourney(r); };

  return (
    <div ref={box} className="relative min-w-0 flex-1 md:max-w-md md:flex-none md:basis-96 md:mr-auto">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
        placeholder="Search customer name or BP SC number"
        aria-label="Search customer name, BP SC number, mobile or ID"
        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-brand focus:bg-white"
      />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => { setText(""); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
          <X size={14} />
        </button>
      )}
      {open && text.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)] md:right-auto md:w-[28rem]">
          {text.trim().length < 2 ? (
            <p className="px-3 py-2 text-sm text-slate-500">Type at least 2 characters.</p>
          ) : error ? (
            <p className="px-3 py-2 text-sm text-rose-600">{error}</p>
          ) : loading && !total ? (
            <p className="px-3 py-2 text-sm text-slate-500">Searching...</p>
          ) : !total ? (
            <p className="px-3 py-2 text-sm text-slate-500">No customer found for “{debounced}”.</p>
          ) : (
            <>
              <p className="px-3 pb-1 pt-1.5 text-xs text-slate-500">
                {total}{plus(shown.cases.more || shown.leads.more)} customer{total === 1 ? "" : "s"} found for “{shown.q}”
                {shown.cases.total > 0 && shown.leads.total > 0 ? ` (${shown.cases.total}${plus(shown.cases.more)} in process, ${shown.leads.total}${plus(shown.leads.more)} leads)` : ""}
                {shown.cases.more || shown.leads.more ? ". Showing the latest; type more to narrow." : ""}
              </p>
              {shown.cases.rows.length > 0 && (
                <ul>{shown.cases.rows.map((r) => <Row key={r.id} r={r} onGo={go} onJourney={showJourney} />)}</ul>
              )}
              {shown.leads.rows.length > 0 && (
                <>
                  <p className="px-3 pb-1 pt-2 text-xs font-medium text-slate-400">Leads (not in process yet)</p>
                  <ul>{shown.leads.rows.map((r) => <Row key={r.id} r={r} onGo={go} />)}</ul>
                </>
              )}
            </>
          )}
        </div>
      )}
      <Modal open={!!journey} onClose={() => setJourney(null)} title="Case timeline" subtitle={journey ? `${journey.customerName} · ${journey.id}` : ""} maxWidth="max-w-3xl">
        {journey && <CaseJourney caseId={journey.id} scroll={false} />}
      </Modal>
    </div>
  );
}
