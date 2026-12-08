"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import TablePagination from "@/components/TablePagination";
import { TABLE_PAGE_SIZES } from "@/lib/tablePagination";
import { CONSUMER_COLUMNS, IMPORT_BATCH, cleanConsumer, findColumns } from "@/lib/consumers";
import { openXlsx, eachRow } from "@/lib/xlsxStream";
import { parseCsv } from "@/lib/misFile";
import { buildXlsx, downloadBlob } from "@/lib/xlsxWrite";

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

// Empty Excel file whose headers are the table's column names; BP SC Number and mobile columns are Text,
// so Excel keeps long numbers exactly. Filled in and imported again as it is.
function exportTemplate() {
  const header = CONSUMER_COLUMNS.map((c) => c.column);
  const textColumns = CONSUMER_COLUMNS.map((c, i) => (c.key === "bpScNumber" || c.key === "mobileNumber" ? i : -1)).filter((i) => i >= 0);
  downloadBlob(buildXlsx([header], { sheetName: "suggestion_data", textColumns }), "suggestion_data_template.xlsx");
}

// Import popup (Leads > Import): reads an Excel / CSV file in the browser, row by row, shows its rows on View and
// saves it in parts of IMPORT_BATCH rows to table suggestion_data.
export default function ConsumerImport({ onClose, onDone }) {
  const [book, setBook] = useState(null); // { kind: "xlsx" | "csv", sheets: [{ name, path, missing }], ... }
  const [sheet, setSheet] = useState("");
  const [state, setState] = useState("idle"); // idle | reading | ready | importing | done
  const [error, setError] = useState("");
  const [progress, setProgress] = useState({ read: 0, saved: 0 });
  const [result, setResult] = useState(null);
  const [preview, setPreview] = useState(null); // { loading } | { rows: [{ n, row, error, raw }] }
  const stop = useRef(false);

  // Closing the popup stops an import that is still running.
  useEffect(() => () => { stop.current = true; }, []);
  const busy = state === "reading" || state === "importing";
  const chosen = book?.sheets.find((s) => s.path === sheet);
  const usable = chosen && !chosen.missing.length;

  async function choose(f) {
    setBook(null);
    setResult(null);
    setPreview(null);
    setError("");
    if (!f) return setState("idle");
    setState("reading");
    try {
      const name = f.name.toLowerCase();
      if (name.endsWith(".csv")) {
        const rows = parseCsv(await f.text());
        const { missing } = findColumns(rows[0] ?? []);
        setBook({ kind: "csv", rows, sheets: [{ name: f.name, path: "csv", missing }] });
        setSheet("csv");
      } else if (name.endsWith(".xlsx")) {
        const opened = await openXlsx(f);
        const sheets = [];
        for (const s of opened.sheets) {
          let header = [];
          await eachRow(opened, s, (cells) => { header = cells; }, 1);
          sheets.push({ ...s, missing: findColumns(header).missing });
        }
        setBook({ kind: "xlsx", opened, sheets });
        setSheet(sheets.find((s) => !s.missing.length)?.path ?? sheets[0]?.path ?? "");
      } else throw new Error("Choose an Excel (.xlsx) or CSV (.csv) file. Save old .xls files as .xlsx first.");
      setState("ready");
    } catch (e) {
      setError(e.message || "The file could not be read.");
      setState("idle");
    }
  }

  // Calls onRow({ n, raw, row, error }) for each data row of the chosen sheet; return false to stop.
  async function readRows(onRow) {
    let columns = null;
    const handle = async (cells, n) => {
      if (!columns) { columns = findColumns(cells).index; return undefined; }
      const raw = Object.fromEntries(Object.entries(columns).map(([k, i]) => [k, i >= 0 ? cells[i] : ""]));
      if (!Object.values(raw).some((v) => String(v ?? "").trim())) return undefined; // blank line
      const { row, error: why } = cleanConsumer(raw);
      return onRow({ n, raw, row, error: why });
    };
    if (book.kind === "csv") {
      for (let i = 0; i < book.rows.length; i++) if ((await handle(book.rows[i], i + 1)) === false) return;
    } else await eachRow(book.opened, chosen, handle);
  }

  // View: every row of the chosen sheet, shown page by page (a 2 lakh row file is read in a few seconds).
  async function view() {
    if (preview?.rows) return setPreview(null);
    setPreview({ loading: true, read: 0 });
    const rows = [];
    let skipped = 0;
    try {
      await readRows((r) => {
        rows.push(r);
        if (!r.row) skipped++;
        if (rows.length % 20000 === 0) setPreview({ loading: true, read: rows.length });
        return true;
      });
      setPreview({ rows, skipped, page: 1, pageSize: TABLE_PAGE_SIZES[0] });
    } catch (e) {
      setPreview(null);
      setError(e.message || "The file could not be read.");
    }
  }

  async function start() {
    if (!usable) return;
    stop.current = false;
    setState("importing");
    setPreview(null);
    setError("");
    const totals = { read: 0, saved: 0, inserted: 0, updated: 0, unchanged: 0, skipped: 0, skippedRows: [] };
    let batch = [];
    const send = async () => {
      if (!batch.length) return;
      const response = await fetch("/api/consumers/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows: batch }) });
      const j = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(j.error || "Saving failed");
      for (const k of ["inserted", "updated", "unchanged", "skipped"]) totals[k] += j[k] || 0;
      totals.saved += batch.length;
      batch = [];
      setProgress({ read: totals.read, saved: totals.saved });
    };
    try {
      await readRows(async ({ n, row }) => {
        if (stop.current) return false;
        totals.read++;
        if (!row) {
          totals.skipped++;
          if (totals.skippedRows.length < 5) totals.skippedRows.push(n);
        } else batch.push(row);
        if (batch.length >= IMPORT_BATCH) await send();
        else if (totals.read % 5000 === 0) setProgress({ read: totals.read, saved: totals.saved });
        return true;
      });
      if (!stop.current) await send();
      setResult({ ...totals, stopped: stop.current, sheet: chosen.name });
      setState("done");
      onDone?.();
    } catch (e) {
      setError(`${e.message || "Import failed"}. ${fmt(totals.saved)} rows were saved; import the file again to continue.`);
      setState("ready");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-stretch gap-3">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3.5 hover:border-brand">
          <FileSpreadsheet size={22} className="shrink-0 text-brand" />
          <div className="min-w-0 flex-1">
            <input id="consumer-import-file" type="file" accept=".xlsx,.csv" disabled={busy} className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-dark" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
            <div className="mt-1.5 text-xs text-slate-500">Excel (.xlsx) or CSV · required columns <span className="font-mono text-slate-600">{CONSUMER_COLUMNS.filter((c) => c.required).map((c) => c.column).join(", ")}</span></div>
            <div className="mt-0.5 text-xs text-slate-500">Optional (shown in the BP SC Number suggestions) <span className="font-mono text-slate-600">{CONSUMER_COLUMNS.filter((c) => !c.required).map((c) => c.column).join(", ")}</span></div>
          </div>
        </label>
        <Button type="button" variant="ghost" className="shrink-0 self-center" disabled={busy} onClick={exportTemplate}><Download size={15} /> Export template</Button>
      </div>
      {state === "reading" && <div className="text-sm text-slate-500">Reading the file…</div>}

      {book && book.sheets.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sheet</span>
          {book.sheets.map((s) => (
            <label key={s.path} title={s.missing.length ? `Missing ${s.missing.join(", ")}` : undefined} className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${s.missing.length ? "cursor-not-allowed border-slate-200 text-slate-400" : sheet === s.path ? "border-brand bg-brand-50 font-semibold text-brand-dark" : "cursor-pointer border-slate-200 text-slate-700"}`}>
              <input type="radio" name="consumer-sheet" className="sr-only" value={s.path} disabled={!!s.missing.length || busy} checked={sheet === s.path} onChange={() => { setSheet(s.path); setPreview(null); }} />
              {s.name}{s.missing.length > 0 && <span className="text-xs">· not usable</span>}
            </label>
          ))}
        </div>
      )}
      {book && chosen && !usable && <div className="text-sm text-red-600">Missing columns: {chosen.missing.join(", ")}</div>}

      {preview?.loading && <div className="text-sm text-slate-500">Reading rows…{preview.read ? ` ${fmt(preview.read)}` : ""}</div>}
      {preview?.rows && (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex items-center justify-between gap-3 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <span>All {fmt(preview.rows.length)} rows of {chosen?.name}</span>
            <span>{fmt(preview.skipped)} will be skipped</span>
          </div>
          <div key={`${preview.page}-${preview.pageSize}`} className="max-h-[45vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs font-semibold uppercase tracking-wider text-slate-500 shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  {CONSUMER_COLUMNS.map((c) => <th key={c.key} className="px-3 py-2 font-mono normal-case">{c.column}</th>)}
                </tr>
              </thead>
              <tbody>
                {preview.rows.slice((preview.page - 1) * preview.pageSize, preview.page * preview.pageSize).map((r) => (
                  <tr key={r.n} className={r.row ? "" : "bg-red-50/70"} title={r.error ? `Skipped: ${r.error}` : undefined}>
                    <td className="border-t border-slate-100 px-3 py-1.5 text-xs tabular-nums text-slate-400">{r.n}</td>
                    {CONSUMER_COLUMNS.map((c) => {
                      const value = String(r.row?.[c.key] ?? r.raw[c.key] ?? "").trim();
                      return <td key={c.key} className={`border-t border-slate-100 px-3 py-1.5 ${c.key === "bpScNumber" || c.key === "mobileNumber" ? "font-mono" : ""} ${value ? "text-slate-700" : c.required ? "text-red-500" : "text-slate-300"}`}>{value || (c.required ? "empty" : "—")}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={preview.page}
            pages={Math.max(1, Math.ceil(preview.rows.length / preview.pageSize))}
            pageSize={preview.pageSize}
            total={preview.rows.length}
            noun="rows"
            onPageChange={(page) => setPreview((p) => ({ ...p, page }))}
            onPageSizeChange={(pageSize) => setPreview((p) => ({ ...p, pageSize, page: 1 }))}
          />
        </div>
      )}

      {state === "importing" && (
        <div className="space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-full animate-pulse rounded-full bg-brand" /></div>
          <div className="text-sm text-slate-600">Read {fmt(progress.read)} rows · saved {fmt(progress.saved)}</div>
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <div className="text-sm font-semibold text-slate-700">{result.stopped ? "Import stopped" : "Import complete"} <span className="font-normal text-slate-400">· {result.sheet} · {fmt(result.read)} rows</span></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[["New", result.inserted, "text-emerald-700"], ["Updated", result.updated, "text-sky-700"], ["Unchanged", result.unchanged, "text-slate-700"], ["Skipped", result.skipped, result.skipped ? "text-amber-700" : "text-slate-700"]].map(([label, value, color]) => (
              <div key={label} className="rounded-xl border border-slate-200 px-3 py-2">
                <div className="text-xs text-slate-500">{label}</div>
                <div className={`text-lg font-semibold tabular-nums ${color}`}>{fmt(value)}</div>
              </div>
            ))}
          </div>
          {result.skipped > 0 && <div className="text-xs text-slate-500">Skipped rows have an empty required column (e.g. row {result.skippedRows.join(", ")}).</div>}
        </div>
      )}
      {error && <div className="text-sm font-medium text-red-600">{error}</div>}

      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        {state === "importing"
          ? <Button type="button" variant="ghost" onClick={() => { stop.current = true; }}>Stop</Button>
          : <Button type="button" variant="ghost" onClick={onClose}>{state === "done" ? "Close" : "Cancel"}</Button>}
        {state !== "done" && <Button type="button" variant="outline" disabled={!usable || busy || preview?.loading} onClick={view}>{preview?.rows ? <><EyeOff size={16} /> Hide</> : <><Eye size={16} /> View</>}</Button>}
        {state !== "done" && <Button type="button" disabled={!usable || busy} onClick={start}><Upload size={16} /> {state === "importing" ? "Importing…" : "Import"}</Button>}
      </div>
    </div>
  );
}
