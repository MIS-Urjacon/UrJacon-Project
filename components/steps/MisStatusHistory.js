"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { DateCell } from "@/components/ui";

// Upload MIS > Saved MIS > Details: every time an upload changed the Status of this BP SC Number (newest first).
// Loaded when the popup opens (one request for this BP SC Number).
export default function MisStatusHistory({ bp }) {
  const [rows, setRows] = useState(null); // null = loading
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/login-mis?history=${encodeURIComponent(bp)}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { rows: [] }))
      .then((j) => setRows(j.rows ?? []))
      .catch((error) => { if (error.name !== "AbortError") setRows([]); });
    return () => controller.abort();
  }, [bp]);

  if (rows === null) return <span className="text-slate-400">Loading…</span>;
  if (!rows.length) return <span className="text-slate-400">No status change since it was saved</span>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <span className="text-slate-500">{r.oldStatus || "No status"}</span>
          <ArrowRight size={13} className="shrink-0 text-slate-400" />
          <span className="font-medium text-slate-800">{r.newStatus || "No status"}</span>
          <span className="text-xs text-slate-400"><DateCell value={r.changedAt} />{r.changedBy ? ` · ${r.changedBy}` : ""}</span>
        </li>
      ))}
    </ul>
  );
}
