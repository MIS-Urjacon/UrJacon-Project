"use client";
import { useState } from "react";
import { ChevronDown, Download, FileImage, FileText, Printer } from "lucide-react";
import { RECEIVE_DOCS, docData } from "@/lib/workflow";
import FileViewer from "@/components/steps/FileViewer";

// The documents the customer handed over at Document Receive (Aadhaar, PAN, Passbook, Bijli Bill, Terrace geotag photo),
// shown as icons (click an icon to open the file) with Download / Print, so the team can print them. Nothing is shown for a case without documents.
export const IMAGE = /\.(jpe?g|png|webp|gif)$/i;
export const VIEWABLE = /\.(jpe?g|png|webp|gif|pdf)$/i; // opened in the page viewer (pictures and PDFs)
const extOf = (url) => (String(url).match(/\.([a-z0-9]+)$/i)?.[1] ?? "jpg").toLowerCase();
const safe = (text) => String(text ?? "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_");
const esc = (text) => String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The case's documents as a flat list: { key, label, name, url }.
export function caseDocumentFiles(row, src = docData(row)) {
  if (!src) return [];
  const out = [];
  for (const [key, label] of RECEIVE_DOCS) {
    const files = key === "terracePhoto" ? src.terracePhotoFiles : key === "paymentAgreement" ? src.paymentAgreementFiles : src[key]?.files;
    for (const [index, file] of (files ?? []).entries()) {
      if (!file?.url) continue;
      const fileLabel = key === "aadhaar" ? `${label} (${index === 0 ? "Front Side" : "Back Side"})` : label;
      out.push({ key, label: fileLabel, name: file.name || fileLabel, url: file.url });
    }
  }
  for (const file of src.ownershipFiles ?? []) if (file?.url) out.push({ key: "ownership", label: "Ownership Doc / Salary Slip", name: file.name || "Ownership Doc / Salary Slip", url: file.url });
  return out;
}

function previousDocumentFiles(row) {
  const steps = row.steps ?? {};
  const documents = [
    ...caseDocumentFiles(row, steps.documentReceive ?? null),
    ...caseDocumentFiles(row, steps.nameCheck ?? null),
  ];
  const uploads = [
    ["quotationFiles", "Quotation Attachment", row.quotationFiles],
    ["ownershipDocument", "Ownership Document", row.ownershipDocument],
    ["acknowledgementFiles", "PMSG Acknowledgement", steps.login?.acknowledgementFiles],
    ["loginImages", "PMSG Login Document", steps.login?.images],
    ["correctionFiles", "Corrected Document / Bill", steps.nameCorrection?.correctionFiles],
    ["ownerFiles", "Owner Change Document", steps.ownerChange?.ownerFiles],
    ["agreementFiles", "Signed Agreement", steps.agreementUpload?.agreementFiles],
    ["photoPdf", "Survey Photos", steps.siteSurvey?.photoPdf],
    ...Object.entries(steps.siteSurvey?.photoItemFiles ?? {}).map(([item, files]) => [
      `survey-${item}`, `Survey Photo · ${item}`, files,
    ]),
  ];
  for (const [key, label, files] of uploads) {
    for (const file of files ?? []) {
      if (file?.url) documents.push({ key, label, name: file.name || label, url: file.url });
    }
  }
  const seen = new Set();
  return documents.filter(({ url }) => {
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

// Prints pictures (one per page) in a print window; PDFs open in their own tab, where the viewer prints them.
export function printFiles(files, title) {
  const images = files.filter((file) => IMAGE.test(file.url));
  files.filter((file) => !IMAGE.test(file.url)).forEach((file) => window.open(file.url, "_blank", "noopener"));
  if (!images.length) return;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><style>@page{margin:12mm}body{margin:0;font-family:sans-serif}figure{margin:0;page-break-after:always;text-align:center}figure:last-child{page-break-after:auto}img{max-width:100%;max-height:250mm;object-fit:contain}figcaption{font-size:12px;color:#555;margin:6px 0}</style></head><body>${images.map((file) => `<figure><figcaption>${esc(file.label)}</figcaption><img src="${esc(file.url)}" alt="${esc(file.label)}"></figure>`).join("")}</body></html>`);
  w.document.close();
  const go = () => { w.focus(); w.print(); };
  const imgs = [...w.document.images];
  let left = imgs.length;
  if (!left) return go();
  imgs.forEach((img) => { if (img.complete) { left -= 1; } else { img.onload = img.onerror = () => { left -= 1; if (left === 0) go(); }; } });
  if (left === 0) go();
}

export default function CaseDocuments({ row, defaultOpen = false, includePrevious = false, title = "Customer documents" }) {
  const files = includePrevious ? previousDocumentFiles(row) : caseDocumentFiles(row);
  const [open, setOpen] = useState(defaultOpen);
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
  const action = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50";
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 px-4 py-2.5">
        <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex items-center gap-2 text-left text-sm font-semibold text-slate-700 hover:text-slate-900">
          <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? "" : "-rotate-90"}`} />
          {title}
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">{files.length}</span>
        </button>
        {open && (
          <button type="button" onClick={() => printFiles(files, `${row.customerName} documents`)} className={action}>
            <Printer size={14} /> Print all
          </button>
        )}
      </div>
      {open && (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {files.map((file, index) => (
            <li key={`${file.url}-${index}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              {/* The icon opens a picture in the viewer on this page, a PDF in a new tab. */}
              <a href={file.url} target="_blank" rel="noreferrer" onClick={(event) => openFile(event, file)} title={`Open ${file.label}`} aria-label={`Open ${file.label}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-dark transition hover:bg-brand-100">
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
      )}
      {view && <FileViewer files={pictures} startUrl={view} onClose={() => setView(null)} downloadName={downloadName} onPrint={(file) => printFiles([file], `${row.customerName} ${file.label}`)} />}
    </section>
  );
}

// Pages that work from the customer's documents (the popup shows them, collapsed, under Important details).
export const DOCUMENT_STEPS = ["login", "nameCorrection", "ownerChange", "agreementUpload", "janSamarth", "bankFileReady"];
