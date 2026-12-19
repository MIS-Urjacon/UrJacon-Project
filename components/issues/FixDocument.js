"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { Button } from "@/components/ui";
import { FIX_DOCUMENTS } from "@/lib/fixDocuments";

// Issues & Problems > Update popup of a "Fix document" issue: upload the document again. The new files replace that document's
// files at Document Receive (POST /api/issue-tracker/[id]/fix-document); the case does not move. The issue is then closed with
// Mark resolved as usual. `current` = the files now on the case (from the context endpoint), shown so the person sees what is replaced.
export default function FixDocument({ row, current = [], onSaved }) {
  const label = FIX_DOCUMENTS[row.fixDocument]?.[0] ?? "Document";
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function save() {
    setError("");
    setSaving(true);
    const res = await fetch(`/api/issue-tracker/${row.id}/fix-document`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files }) });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(j.error ?? `Could not save the document (error ${res.status})`);
    setDone(true);
    onSaved?.(j);
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="text-sm font-semibold text-slate-700">Upload {label} again</div>
        <div className="text-xs text-slate-400">The new file replaces the one at Document Receive. The case does not move.</div>
      </div>
      <div className="space-y-3 p-4">
        {current.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            Now on the case:
            {current.map((f) => (
              <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 hover:border-brand"><FileText size={12} /> {f.name}</a>
            ))}
          </div>
        )}
        {done ? <p className="text-sm font-medium text-emerald-700">{label} uploaded again. Now mark the issue resolved.</p> : (
          <>
            <FileUpload files={files} onChange={setFiles} onUploadingChange={setUploading} max={5} folder="Documents" keepOriginal />
            <div className="flex items-center gap-3">
              <Button type="button" onClick={save} disabled={saving || uploading || files.length === 0}>{saving ? "Saving..." : `Save ${label}`}</Button>
              {error && <span className="text-sm text-rose-600">{error}</span>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
