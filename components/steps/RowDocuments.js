"use client";
import { useState } from "react";
import { Download, FileImage, FileText, Printer } from "lucide-react";
import Modal from "@/components/Modal";
import FileViewer from "@/components/steps/FileViewer";
import { IMAGE, VIEWABLE, printFiles } from "@/components/steps/CaseDocuments";

// The Documents column of the case tables: every file of the case as an icon, so it can be opened straight from the table
// (`row.documents`, added by the list API: lib/caseDocumentsQuery.js). Four icons fit in the cell; "+N" opens the full list.
const SHOWN = 4;
const extOf = (url) => (String(url).match(/\.([a-z0-9]+)$/i)?.[1] ?? "jpg").toLowerCase();
const safe = (text) => String(text ?? "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_");
const iconBox = "flex h-9 w-9 shrink-0 md:h-7 md:w-7 items-center justify-center rounded-md bg-brand-50 text-brand-dark transition hover:bg-brand-100";
const action = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50";

const Icon = ({ file, size = 15 }) => (IMAGE.test(file.url) ? <FileImage size={size} /> : <FileText size={size} />);

export default function RowDocuments({ row }) {
  const files = row?.documents ?? [];
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(null); // url of the picture open in the viewer
  if (!files.length) return null;
  const pictures = files.filter((file) => VIEWABLE.test(file.url));
  // A picture or PDF opens in the viewer on this page (a ctrl / cmd click still opens a tab).
  const openFile = (event, file) => {
    if (!VIEWABLE.test(file.url) || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    setView(file.url);
  };
  const downloadName = (file) => `${safe(row.customerName) || row.id}_${safe(file.label)}.${extOf(file.url)}`;
  return (
    <>
      <div className="flex items-center gap-1">
        {files.slice(0, SHOWN).map((file) => (
          <a key={file.url} href={file.url} target="_blank" rel="noreferrer" onClick={(event) => openFile(event, file)} title={file.label} aria-label={`Open ${file.label}`} className={iconBox}>
            <Icon file={file} />
          </a>
        ))}
        {files.length > SHOWN && (
          <button type="button" onClick={() => setOpen(true)} title={`All ${files.length} documents`} aria-label={`All ${files.length} documents`} className={`${iconBox} text-[11px] font-medium`}>
            +{files.length - SHOWN}
          </button>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Documents" subtitle={`${row.customerName ?? ""} · ${row.id}`} maxWidth="max-w-xl">
        <div className="mb-3 flex justify-end">
          <button type="button" onClick={() => printFiles(files, `${row.customerName} documents`)} className={action}>
            <Printer size={14} /> Print all
          </button>
        </div>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {files.map((file) => (
            <li key={file.url} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <a href={file.url} target="_blank" rel="noreferrer" onClick={(event) => openFile(event, file)} title={`Open ${file.label}`} aria-label={`Open ${file.label}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-dark transition hover:bg-brand-100">
                <Icon file={file} size={20} />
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
      </Modal>
      {view && <FileViewer files={pictures} startUrl={view} onClose={() => setView(null)} downloadName={downloadName} onPrint={(file) => printFiles([file], `${row.customerName} ${file.label}`)} />}
    </>
  );
}
