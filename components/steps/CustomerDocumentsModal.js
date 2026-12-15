"use client";
import { useEffect, useState } from "react";
import { Archive, Download, FileImage, FileText, Printer } from "lucide-react";
import Modal from "@/components/Modal";
import { POPUP_WIDTH } from "@/lib/popup";
import { IMAGE, printFiles } from "@/components/steps/CaseDocuments";
import { groupDocuments } from "@/lib/documentGroups";
import { buildZip } from "@/lib/zipWrite";
import { downloadBlob } from "@/lib/xlsxWrite";

// Customer Documents popup: every file uploaded for one customer, grouped by the page it came from; only files that exist are shown.
// A picture opens in the page viewer (components/steps/PictureLinks.js), a PDF in a tab. Download all = one .zip (made in the browser:
// each file is fetched once, so the bandwidth is the same as downloading them one by one).
const extOf = (url) => (String(url).match(/\.([a-z0-9]+)$/i)?.[1] ?? "jpg").toLowerCase();
const safe = (text) => String(text ?? "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_");
const action = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

export default function CustomerDocumentsModal({ row, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [zipping, setZipping] = useState(null); // { done, total } while the zip is being made
  const [zipNote, setZipNote] = useState("");

  useEffect(() => {
    if (!row) return undefined;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opening another customer starts a new request
    setData(null);
    setError("");
    setZipNote("");
    fetch(`/api/customer-documents?case=${encodeURIComponent(row.id)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not load the documents (error ${r.status})`);
        setData(j);
      })
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [row]);

  const files = data?.documents ?? [];
  const groups = groupDocuments(files);
  const name = safe(row?.customerName) || row?.id;
  const downloadName = (file) => `${name}_${safe(file.label)}.${extOf(file.url)}`;

  async function downloadAll() {
    setZipNote("");
    setZipping({ done: 0, total: files.length });
    const entries = [];
    const used = new Set();
    let failed = 0;
    for (const { group, files: list } of groups) {
      for (const file of list) {
        try {
          const res = await fetch(file.url);
          if (!res.ok) throw new Error(String(res.status));
          const data = new Uint8Array(await res.arrayBuffer());
          let path = `${name}/${safe(group)}/${safe(file.label)}.${extOf(file.url)}`;
          for (let n = 2; used.has(path); n++) path = `${name}/${safe(group)}/${safe(file.label)}_${n}.${extOf(file.url)}`;
          used.add(path);
          entries.push({ name: path, data });
        } catch {
          failed += 1;
        }
        setZipping((z) => z && { ...z, done: z.done + 1 });
      }
    }
    setZipping(null);
    if (!entries.length) return setZipNote("Could not download the files. Try again.");
    downloadBlob(buildZip(entries), `${name}_documents.zip`);
    setZipNote(failed ? `${entries.length} files downloaded, ${failed} could not be read.` : `${entries.length} files downloaded.`);
  }

  return (
    <Modal open={Boolean(row)} onClose={onClose} title="Customer documents" subtitle={row ? `${row.customerName} · ${row.id}${row.bpScNumber ? ` · ${row.bpScNumber}` : ""}` : ""} maxWidth={POPUP_WIDTH}>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {!error && !data && <div className="space-y-3" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12 w-full" />)}</div>}
      {data && !files.length && <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">No document has been uploaded for this customer yet.</div>}
      {data && files.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-500">{files.length} {files.length === 1 ? "file" : "files"} uploaded. Only uploaded files are listed.</div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => printFiles(files, `${row.customerName} documents`)} className={action}><Printer size={14} /> Print all</button>
              <button type="button" onClick={downloadAll} disabled={Boolean(zipping)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-dark px-3 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60">
                <Archive size={14} /> {zipping ? `Preparing ${zipping.done} of ${zipping.total}…` : "Download all (ZIP)"}
              </button>
            </div>
          </div>
          {zipNote && <div className="mb-3 text-xs text-slate-500" role="status">{zipNote}</div>}
          <div className="space-y-4">
            {groups.map(({ group, files: list }) => (
              <section key={group} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex items-center justify-between bg-slate-50/70 px-4 py-2 text-sm font-semibold text-slate-700">
                  {group}
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">{list.length}</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {list.map((file) => (
                    <li key={file.url} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                      <a href={file.url} target="_blank" rel="noreferrer" title={`Open ${file.label}`} aria-label={`Open ${file.label}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-dark transition hover:bg-brand-100">
                        {IMAGE.test(file.url) ? <FileImage size={20} /> : <FileText size={20} />}
                      </a>
                      <div className="min-w-0 flex-1 basis-40">
                        <div className="text-sm font-semibold text-slate-800">{file.label}</div>
                        <div className="truncate text-xs text-slate-400" title={file.name}>{file.name}</div>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <a href={file.url} download={downloadName(file)} className={action}><Download size={14} /> Download</a>
                        <button type="button" onClick={() => printFiles([file], `${row.customerName} ${file.label}`)} className={action}><Printer size={14} /> Print</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
