"use client";
import { useRef, useState } from "react";
import { FileText, Loader2, UploadCloud, X } from "lucide-react";
import { SURVEY_PDF_MAX } from "@/lib/surveyFields";
import { compressImage } from "@/lib/imageCompress";

const ENDPOINT = "/api/upload/survey-pdf";
const ACCEPTED = "application/pdf,image/jpeg,image/png,image/webp,image/gif";

async function send(file) {
  const { direct } = await (await fetch(ENDPOINT)).json();
  let body;
  if (direct) body = JSON.stringify({ size: file.size, type: file.type });
  else { body = new FormData(); body.append("file", file); }
  const response = await fetch(ENDPOINT, { method: "POST", body, headers: direct ? { "Content-Type": "application/json" } : undefined });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error);
  if (direct) {
    const put = await fetch(result.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    if (!put.ok) throw new Error();
  }
  return { url: result.url, name: file.name, type: file.type };
}

// One optional PDF or picture, up to 10 MB. `files` is [] or [{ url, name, type }].
export default function SurveyPdfUpload({ files, onChange, onBusyChange, readOnly }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ACCEPTED.split(",").includes(file.type)) return setError("Choose a PDF or an image (JPG, PNG, WEBP, GIF).");
    setError("");
    setBusy(true);
    onBusyChange?.(true);
    try {
      const ready = file.type === "application/pdf" ? file : await compressImage(file);
      if (ready.size > SURVEY_PDF_MAX) throw new Error("File is larger than 10 MB.");
      onChange([await send(ready)]);
    } catch (e) {
      setError(e.message || "Could not upload the file. Please try again.");
    }
    setBusy(false);
    onBusyChange?.(false);
  }

  return (
    <div>
      {files.map((file) => (
        <div key={file.url} className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
          <FileText size={16} className="shrink-0 text-slate-400" />
          <a href={file.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 hover:text-brand-dark">{file.name || "Survey file"}</a>
          {!readOnly && <button type="button" aria-label="Remove file" onClick={() => onChange([])} className="shrink-0 text-slate-400 hover:text-rose-600"><X size={15} /></button>}
        </div>
      ))}
      {!readOnly && !files.length && (
        <button type="button" onClick={() => input.current?.click()} disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-4 text-sm text-slate-500 transition hover:border-brand hover:bg-brand-50 hover:text-brand-dark disabled:opacity-60">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <UploadCloud size={18} />}
          {busy ? "Uploading..." : "Click to upload PDF or image (max 10 MB)"}
        </button>
      )}
      {readOnly && !files.length && <div className="text-sm text-slate-400">No file uploaded</div>}
      <input ref={input} type="file" hidden accept={ACCEPTED} onChange={pick} />
      {error && <div className="mt-2 text-sm font-medium text-rose-600">{error}</div>}
    </div>
  );
}
