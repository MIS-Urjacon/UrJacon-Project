"use client";
import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import { IMPORT_COLUMNS, collectImport, findImportColumns } from "@/lib/mastersImport";
import { openXlsx, eachRow } from "@/lib/xlsxStream";
import { parseCsv } from "@/lib/misFile";
import { buildXlsx, downloadBlob } from "@/lib/xlsxWrite";

const LABEL = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c.key, c.label]));

// One template for every master: a column per master (and Office Code / Office Address). Fill only what you need.
function exportTemplate() {
  downloadBlob(buildXlsx([IMPORT_COLUMNS.map((c) => c.label)], { sheetName: "system_masters" }), "system_masters_template.xlsx");
}

// Reads the file in the browser: the first sheet (xlsx) / the file (csv) that has at least one master column.
async function readFile(file) {
  const name = file.name.toLowerCase();
  let rows = null;
  if (name.endsWith(".csv")) rows = parseCsv(await file.text());
  else if (name.endsWith(".xlsx")) {
    const book = await openXlsx(file);
    for (const sheet of book.sheets) {
      const found = [];
      await eachRow(book, sheet, (cells) => { found.push(cells); return found.length < 20000; });
      if (found.length && Object.keys(findImportColumns(found[0]).index).length) { rows = found; break; }
    }
  } else throw new Error("Choose an Excel (.xlsx) or CSV (.csv) file. Save old .xls files as .xlsx first.");
  if (!rows || rows.length < 2) throw new Error("The file has no data rows.");
  const { index, ignored } = findImportColumns(rows[0]);
  if (!Object.keys(index).length) throw new Error("No master column found in the first row. Use Export Template for the right headers.");
  return { ...collectImport(rows.slice(1), index), index, ignored };
}

// Settings > System Masters > Import: whatever is filled in the template is added to the masters in the database.
export default function MastersImport({ onClose, onDone }) {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [data, setData] = useState(null); // { masters, offices, index, ignored }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function pick(event) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setError("");
    setResult(null);
    setData(null);
    setBusy(true);
    try {
      setData(await readFile(chosen));
      setFile(chosen);
    } catch (e) {
      setError(e.message || "The file could not be read.");
    }
    setBusy(false);
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/masters/import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masters: data.masters, offices: data.offices }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Import failed");
      setResult(body.counts);
      onDone?.(body.masters);
    } catch (e) {
      setError(e.message || "Import failed");
    }
    setBusy(false);
  }

  const lines = data ? [
    ...Object.entries(data.masters).map(([key, list]) => ({ key, label: LABEL[key], count: list.length })),
    ...(data.offices.length ? [{ key: "office", label: "Office (code + address)", count: data.offices.length }] : []),
  ] : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
        <p className="max-w-md text-sm text-slate-500">
          One template for every master. Fill any column you need and leave the others empty; the values are added to the masters. A value that already exists is left as it is.
        </p>
        <Button variant="ghost" type="button" onClick={exportTemplate}><Download size={15} /> Export template</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy} onClick={() => input.current?.click()}><Upload size={15} /> {file ? "Choose another file" : "Choose file"}</Button>
        <input ref={input} type="file" hidden accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={pick} />
        {file && <span className="inline-flex items-center gap-1.5 text-sm text-slate-600"><FileSpreadsheet size={15} />{file.name}</span>}
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

      {data && !result && (
        <div className="rounded-xl border border-slate-200">
          <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500">Found in the file</div>
          <ul className="divide-y divide-slate-100 text-sm">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center justify-between px-4 py-2"><span className="font-medium text-slate-700">{l.label}</span><span className="tabular-nums text-slate-500">{l.count} {l.count === 1 ? "value" : "values"}</span></li>
            ))}
          </ul>
          {data.ignored.length > 0 && <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">Not a master column, ignored: {data.ignored.join(", ")}</div>}
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="font-semibold">Imported</div>
          <ul className="mt-1 space-y-0.5">
            {Object.entries(result).map(([key, c]) => (
              <li key={key}>{key === "office" ? "Office" : LABEL[key]}: <b>{c.added}</b> added · {c.existing} {key === "office" ? "address updated" : "already there"}{c.invalid ? ` · ${c.invalid} skipped (empty, too long or incomplete)` : ""}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end gap-3">
        <Button variant="ghost" type="button" onClick={onClose}>{result ? "Close" : "Cancel"}</Button>
        {!result && <Button type="button" disabled={busy || !data} onClick={save}>{busy ? "Working..." : "Import"}</Button>}
      </div>
    </div>
  );
}
