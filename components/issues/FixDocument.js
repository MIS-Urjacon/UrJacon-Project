"use client";

import { useEffect, useState } from "react";
import FileUpload from "@/components/FileUpload";
import { Button } from "@/components/ui";

// Issues & Problems > Update popup of a "Fix document" issue: every document of the case is listed with its files. A file can be
// removed (x) and another uploaded; Save replaces the changed documents at Document Receive (POST /api/issue-tracker/[id]/fix-document).
// The case does not move; the issue is then closed with Mark resolved as usual.
const same = (a, b) => a.length === b.length && a.every((f, i) => f.url === b[i].url);

export default function FixDocument({ row }) {
  const [docs, setDocs] = useState(null); // [{ key, label, files }] as saved
  const [edit, setEdit] = useState({}); // key -> files being edited
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/issue-tracker/${row.id}/fix-document`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setDocs(j.documents))
      .catch((e) => { if (e?.name !== "AbortError") setError("The documents could not be loaded."); });
    return () => controller.abort();
  }, [row.id]);

  const filesOf = (d) => edit[d.key] ?? d.files;
  const changed = (docs ?? []).filter((d) => edit[d.key] && !same(edit[d.key], d.files));

  async function save() {
    setError("");
    setSaved("");
    setSaving(true);
    const res = await fetch(`/api/issue-tracker/${row.id}/fix-document`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ documents: Object.fromEntries(changed.map((d) => [d.key, edit[d.key]])) }) });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(j.error ?? `Could not save the documents (error ${res.status})`);
    setDocs(j.documents);
    setEdit({});
    setSaved("Documents saved. Now mark the issue resolved.");
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="text-sm font-semibold text-slate-700">Fix documents</div>
        <div className="text-xs text-slate-400">Remove a file with x and upload the right one. Saving replaces it at Document Receive; the case does not move.</div>
      </div>
      <div className="p-4">
        {!docs && !error && <div className="skeleton h-24 w-full" />}
        {docs && (
          <ul className="divide-y divide-slate-100">
            {docs.map((d) => (
              <li key={d.key} className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[11rem_1fr]">
                <span className="text-sm font-medium text-slate-700">{d.label}{edit[d.key] && !same(edit[d.key], d.files) ? <span className="ml-1.5 text-xs font-normal text-amber-600">changed</span> : null}</span>
                <FileUpload compact files={filesOf(d)} onChange={(files) => setEdit((e) => ({ ...e, [d.key]: files }))} onUploadingChange={setUploading} max={5} folder="Documents" keepOriginal />
              </li>
            ))}
          </ul>
        )}
        {docs && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={save} disabled={saving || uploading || changed.length === 0}>{saving ? "Saving..." : `Save documents${changed.length ? ` (${changed.length})` : ""}`}</Button>
            {error && <span className="text-sm text-rose-600">{error}</span>}
            {saved && <span className="text-sm font-medium text-emerald-700">{saved}</span>}
          </div>
        )}
        {!docs && error && <span className="text-sm text-rose-600">{error}</span>}
      </div>
    </section>
  );
}
