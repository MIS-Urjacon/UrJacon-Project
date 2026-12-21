"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import * as T from "@/components/tableStyles";
import { Pill } from "@/components/ui";
import CaseJourney from "@/components/CaseJourney";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// Case Timeline page. It has no sidebar link any more: the journey is opened from the Journey tab of a row's Details popup and from
// the top-bar search; this page stays for direct links (`/case-timeline?case=C-0982`). Search a case, open it, read its whole journey.
export default function CaseTimelinePage() {
  const [q, setQ] = useState("");
  const debounced = useDebouncedValue(q);
  const [rows, setRows] = useState([]);
  const [searching, setSearching] = useState(false);
  const [caseId, setCaseId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { // ?case= opens a case directly (and ?q= fills the search)
    const params = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the address
    if (params.get("case")) setCaseId(params.get("case"));
    if (params.get("q")) setQ(params.get("q"));
  }, []);

  useEffect(() => {
    if (caseId) return;
    const controller = new AbortController();
    setSearching(true); // eslint-disable-line react-hooks/set-state-in-effect -- a new search starts a new request
    setError("");
    fetch(`/api/case-timeline?q=${encodeURIComponent(debounced)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not search (error ${r.status})`);
        setRows(j.rows ?? []);
        setSearching(false);
      })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setRows([]); setSearching(false); } });
    return () => controller.abort();
  }, [debounced, caseId]);

  function open(id) {
    window.history.replaceState(null, "", id ? `/case-timeline?case=${encodeURIComponent(id)}` : "/case-timeline");
    setCaseId(id);
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <h1 className={T.PAGE_TITLE}>Case Timeline</h1>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {!caseId && (
        <div className={T.CARD}>
          <div className="flex h-12 items-center gap-2 border-b border-slate-200 px-4 text-slate-400 focus-within:text-slate-600">
            <Search size={16} />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer name, BP SC Number, mobile or Case ID"
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100">
            {rows.map((r) => (
              <button key={r.id} type="button" onClick={() => open(r.id)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 text-left hover:bg-slate-50">
                <span className="min-w-[200px] font-medium text-slate-800">{r.customerName}</span>
                <span className="font-mono text-xs text-slate-500">{r.id}</span>
                <span className="font-mono text-xs text-slate-500">{r.bpScNumber || "—"}</span>
                <span className="text-xs text-slate-500">{[r.village, r.state].filter(Boolean).join(", ") || "—"}</span>
                <span className="ml-auto"><Pill color={r.stage === "done" ? "green" : "blue"}>{r.stageLabel}</Pill></span>
              </button>
            ))}
            {!searching && rows.length === 0 && <div className="px-4 py-10 text-center text-sm text-slate-400">{debounced ? "No case found." : "No case to show."}</div>}
            {searching && rows.length === 0 && <div className="px-4 py-10 text-center text-sm text-slate-400">Searching...</div>}
          </div>
        </div>
      )}

      {caseId && (
        <>
          <button type="button" onClick={() => open("")} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={15} /> All cases</button>
          <CaseJourney caseId={caseId} showCard />
        </>
      )}
    </div>
  );
}
