"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import DropSelect from "@/components/Select";

// Photos / PDFs the customer sent on WhatsApp. "Add as" copies one into a document row of the popup; Submit still saves the case.
// Nothing is shown when the customer sent no file.
export default function WhatsAppFiles({ caseId, targets, onAdd, onBusy }) {
  const [files, setFiles] = useState([]);
  const [added, setAdded] = useState({}); // file id -> label it was added as
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/chatapp/case-files?case=${encodeURIComponent(caseId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? "Could not load the WhatsApp files"); return j; })
      .then((j) => setFiles(j.files ?? []))
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [caseId]);

  async function add(file, key) {
    const target = targets.find(([k]) => k === key);
    if (!target) return;
    setError("");
    setBusy(file.id);
    onBusy(true);
    try {
      const res = await fetch("/api/chatapp/case-files", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId, id: file.id }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Could not add the file");
      onAdd(key, { url: j.url, name: j.name, type: j.type });
      setAdded((all) => ({ ...all, [file.id]: target[1] }));
    } catch (e) {
      setError(e.message);
    }
    setBusy("");
    onBusy(false);
  }

  if (!files.length && !error) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Files from WhatsApp</div>
        {files.length > 0 && <p className="mt-0.5 text-xs text-slate-500">Sent by the customer. Open a file to check it, then choose which document it is.</p>}
      </div>
      {error && <div className="mb-2 text-sm font-medium text-rose-600">{error}</div>}
      <div className="grid max-h-80 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
        {files.map((f) => (
          <div key={f.id} className="min-w-0 space-y-1.5">
            <a href={f.url} target="_blank" rel="noreferrer" title={f.caption || f.name} className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {f.type.startsWith("image/")
                // eslint-disable-next-line @next/next/no-img-element -- a picture on ChatApp's own server
                ? <img src={f.url} alt={f.name} loading="lazy" className="h-full w-full object-cover" />
                : <FileText size={28} className="text-slate-400" />}
            </a>
            <div className="truncate text-[11px] text-slate-500" title={f.name}>{f.at ? new Date(f.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : ""} · {f.caption || f.name}</div>
            <DropSelect className="field" variant="dropdown" aria-label={`Add ${f.name} as`} disabled={Boolean(busy)} value="" onChange={(e) => add(f, e.target.value)}>
              <option value="">{busy === f.id ? "Adding..." : added[f.id] ? `Added: ${added[f.id]}` : "Add as..."}</option>
              {targets.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </DropSelect>
          </div>
        ))}
      </div>
    </section>
  );
}
