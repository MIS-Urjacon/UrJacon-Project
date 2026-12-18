"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FileSpreadsheet, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import TablePagination from "@/components/TablePagination";
import { TABLE_PAGE_SIZES } from "@/lib/tablePagination";
import { LEAD_IMPORT_BATCH, LEAD_IMPORT_COLUMNS, cleanLeadRow, findLeadColumns } from "@/lib/leadImport";
import { openXlsx, eachRow } from "@/lib/xlsxStream";
import { parseCsv } from "@/lib/misFile";
import { buildWorkbook, buildXlsx, downloadBlob } from "@/lib/xlsxWrite";

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");
const REQUIRED = LEAD_IMPORT_COLUMNS.filter((c) => c.required);
const OPTIONAL = LEAD_IMPORT_COLUMNS.filter((c) => !c.required);
const MAX_ROWS = 20000; // a file is edited in the browser: keep it to a size the page handles comfortably
const last10 = (mobile) => String(mobile ?? "").replace(/\D/g, "").slice(-10);
const WIDTH = { customerName: 170, mobile: 128, source: 138, village: 150, state: 132, email: 180, address: 190, bpScNumber: 132, productInterested: 108, connectionType: 118, kwWanted: 86, monthlyBill: 96, branch: 100, temperature: 150, remark: 210, leadDate: 150 };

// Template: sheet "Leads" is the empty file to fill (required headers yellow, optional grey); sheet "Instructions" lists every
// column with Required / Optional, what to enter, the allowed values and an example. Instructions is ignored by the import.
function exportTemplate() {
  const cols = LEAD_IMPORT_COLUMNS;
  const leads = { name: "Leads", rows: [cols.map((c) => c.column)], textColumns: cols.map((c, i) => (c.text ? i : -1)).filter((i) => i >= 0), headerFill: (i) => (cols[i].required ? "required" : "optional") };
  const guide = [["Column", "Required / Optional", "What to enter", "Allowed values", "Example"]];
  for (const c of cols) guide.push([c.column, c.required ? "REQUIRED" : "Optional", c.help, c.allowed ? c.allowed.join(" / ") : "", c.example]);
  guide.push([], ["How the import works"]);
  for (const line of [
    "Fill the Leads sheet (one lead per row; do not rename or delete the header row). Yellow headers are required in every row, grey headers are optional.",
    "After you choose the file, the import shows every row in an editable table: wrong cells are red and can be corrected there before importing. Only rows without a problem are imported.",
    "A mobile number that already belongs to an OPEN lead, or that appears twice in the file, is not imported (one open lead per mobile number).",
    "Every imported lead is an open lead at the first step: it appears in Leads > Open. Nothing is assigned; the Submitted By column shows the person who imported.",
    "Keep Mobile Number, BP SC Number and Lead Date as Text (the template already does) so Excel does not change long numbers.",
  ]) guide.push([line]);
  const instructions = { name: "Instructions", rows: guide, widths: [22, 20, 70, 38, 28], wrapColumns: [2, 3] };
  downloadBlob(buildWorkbook([leads, instructions]), "leads_import_template.xlsx");
}

function downloadSkipped(list) {
  const rows = [["row", "customer_name", "mobile_number", "reason"], ...list.map((s) => [String(s.n), s.name, s.mobile, s.reason])];
  downloadBlob(buildXlsx(rows, { sheetName: "Not imported", textColumns: [2] }), "leads_import_not_imported_rows.xlsx");
}

const kindOf = (reason) => (reason.startsWith("An open lead") ? "open" : reason.startsWith("Same mobile") ? "file" : "invalid");
const cellText = (v) => (v === null || v === undefined ? "" : String(v));

// Leads page > Import > Lead import. Choosing a file opens its rows in an editable table right away: every row is checked with the same
// rules as the server (required columns marked, wrong cells red, the reason in the Check column), a cell can be corrected or a row
// removed, and Import sends the rows as they are now. A row with a problem is not imported; the corrected ones can be imported again.
export default function LeadImport({ onClose, onDone }) {
  const [state, setState] = useState("idle"); // idle | reading | ready | importing
  const [error, setError] = useState("");
  const [book, setBook] = useState(null); // { kind, rows | opened, sheets: [{ name, path, missing }] }
  const [sheet, setSheet] = useState("");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState(null); // [{ n, raw, serverIssue, checkedMobile }] — null until a file is read
  const [filter, setFilter] = useState("all"); // all | fix | ready
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(TABLE_PAGE_SIZES[0]);
  const [showGuide, setShowGuide] = useState(true);
  const [branches, setBranches] = useState(null); // Branch master (dropdown + check); the server checks again
  const [checking, setChecking] = useState(null); // { done, total } while the open-lead check runs
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const stop = useRef(false);
  const generation = useRef(0); // a new file / sheet makes the answers of an older check useless

  useEffect(() => () => { stop.current = true; generation.current++; }, []);
  useEffect(() => {
    fetch("/api/masters", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m) => { if (Array.isArray(m?.branch)) setBranches(m.branch); }).catch(() => {});
  }, []);
  const busy = state === "reading" || state === "importing";

  // Check of every row with the current values: client rules, the same mobile twice in the file, and what the system said about open leads.
  const checked = useMemo(() => {
    if (!rows) return null;
    const first = new Map();
    const list = rows.map((r) => {
      const { row, error: why, fields } = cleanLeadRow(r.raw, { branches });
      let status = row ? { ok: true, text: "OK", fields: [] } : { ok: false, text: why, fields: fields ?? [] };
      if (row) {
        const key = last10(row.mobile);
        if (first.has(key)) status = { ok: false, text: `Same mobile number as row ${first.get(key)}`, fields: ["mobile"] };
        else {
          first.set(key, r.n);
          if (r.serverIssue) status = { ok: false, text: r.serverIssue, fields: ["mobile"] };
        }
      }
      return { ...r, status, clean: row ?? null };
    });
    return { list, ready: list.filter((r) => r.status.ok).length };
  }, [rows, branches]);
  const fixCount = checked ? checked.list.length - checked.ready : 0;
  const shown = useMemo(() => (checked ? checked.list.filter((r) => (filter === "fix" ? !r.status.ok : filter === "ready" ? r.status.ok : true)) : []), [checked, filter]);
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const cur = Math.min(page, pages);

  async function choose(f) {
    generation.current++;
    setBook(null); setRows(null); setResult(null); setError(""); setFilter("all"); setPage(1); setChecking(null);
    setFileName(f?.name ?? "");
    if (!f) { setState("idle"); return; }
    setState("reading");
    try {
      const name = f.name.toLowerCase();
      let next;
      if (name.endsWith(".csv")) {
        const all = parseCsv(await f.text());
        next = { kind: "csv", rows: all, sheets: [{ name: f.name, path: "csv", missing: findLeadColumns(all[0] ?? []).missing }] };
      } else if (name.endsWith(".xlsx")) {
        const opened = await openXlsx(f);
        const sheets = [];
        for (const s of opened.sheets) {
          let header = [];
          await eachRow(opened, s, (cells) => { header = cells; }, 1);
          sheets.push({ ...s, missing: findLeadColumns(header).missing });
        }
        next = { kind: "xlsx", opened, sheets };
      } else throw new Error("Choose an Excel (.xlsx) or CSV (.csv) file. Save an old .xls file as .xlsx first.");
      setBook(next);
      const usable = next.sheets.find((s) => !s.missing.length);
      if (!usable) { setState("idle"); return; }
      setSheet(usable.path);
      await loadSheet(next, usable);
    } catch (e) {
      setError(e.message || "The file could not be read.");
      setState("idle");
    }
  }

  // Reads every data row of the sheet into the editable table, then asks the system which mobile numbers already have an open lead.
  async function loadSheet(b, s) {
    const mine = ++generation.current;
    setState("reading"); setRows(null); setResult(null); setChecking(null); setFilter("all"); setPage(1); setError("");
    const list = [];
    let columns = null;
    const handle = (cells, n) => {
      if (!columns) { columns = findLeadColumns(cells).index; return undefined; }
      const raw = Object.fromEntries(Object.entries(columns).map(([k, i]) => [k, i >= 0 ? cellText(cells[i]) : ""]));
      if (!Object.values(raw).some((v) => v.trim())) return undefined; // blank line
      if (list.length >= MAX_ROWS) throw new Error(`The file has more than ${fmt(MAX_ROWS)} rows. Split it into smaller files.`);
      list.push({ n, raw, serverIssue: "", checkedMobile: "" });
      return undefined;
    };
    try {
      if (b.kind === "csv") b.rows.forEach((cells, i) => handle(cells, i + 1));
      else await eachRow(b.opened, s, handle);
    } catch (e) {
      setError(e.message || "The file could not be read.");
      setState("idle");
      return;
    }
    if (mine !== generation.current) return;
    setRows(list); setShowGuide(false); setState("ready");
    serverCheck(list, mine);
  }

  // Dry run on the server for the rows that pass the client rules: marks the mobile numbers that already have an open lead.
  async function serverCheck(list, mine) {
    const candidates = list.map((r) => ({ r, c: cleanLeadRow(r.raw, { branches }) })).filter((x) => x.c.row);
    if (!candidates.length) return;
    setChecking({ done: 0, total: candidates.length });
    const found = new Map();
    for (let i = 0; i < candidates.length; i += LEAD_IMPORT_BATCH) {
      if (mine !== generation.current) return;
      const part = candidates.slice(i, i + LEAD_IMPORT_BATCH);
      try {
        const response = await fetch("/api/leads/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dryRun: true, rows: part.map((x) => ({ n: x.r.n, ...x.r.raw })) }) });
        const j = await response.json().catch(() => ({}));
        for (const s of j.skipped ?? []) if (kindOf(s.reason) === "open") found.set(s.n, s.reason);
      } catch { /* the server checks again at import */ }
      setChecking({ done: Math.min(i + LEAD_IMPORT_BATCH, candidates.length), total: candidates.length });
    }
    if (mine !== generation.current) return;
    const marks = new Map(candidates.map((x) => [x.r.n, last10(x.c.row.mobile)]));
    setRows((prev) => prev && prev.map((r) => (marks.has(r.n) && !r.serverIssue && last10(cleanLeadRow(r.raw, { branches }).row?.mobile) === marks.get(r.n) ? { ...r, serverIssue: found.get(r.n) ?? "", checkedMobile: marks.get(r.n) } : r)));
    setChecking(null);
  }

  function edit(n, key, value) {
    setRows((prev) => prev.map((r) => (r.n === n ? { ...r, raw: { ...r.raw, [key]: value }, serverIssue: key === "mobile" ? "" : r.serverIssue } : r)));
  }
  // After a mobile number was edited: ask the system about that one row (the file-wide repeat check is instant, in `checked`).
  async function recheck(n) {
    const r = rows?.find((x) => x.n === n);
    const c = r && cleanLeadRow(r.raw, { branches });
    if (!c?.row || last10(c.row.mobile) === r.checkedMobile) return;
    const mine = generation.current;
    try {
      const response = await fetch("/api/leads/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dryRun: true, rows: [{ n, ...r.raw }] }) });
      const j = await response.json().catch(() => ({}));
      if (mine !== generation.current) return;
      const issue = (j.skipped ?? []).find((s) => kindOf(s.reason) === "open")?.reason ?? "";
      setRows((prev) => prev.map((x) => (x.n === n && last10(cleanLeadRow(x.raw, { branches }).row?.mobile) === last10(c.row.mobile) ? { ...x, serverIssue: issue, checkedMobile: last10(c.row.mobile) } : x)));
    } catch { /* the server checks again at import */ }
  }
  const removeRow = (n) => setRows((prev) => prev.filter((r) => r.n !== n));

  async function start() {
    const ready = checked.list.filter((r) => r.status.ok);
    if (!ready.length) return;
    stop.current = false;
    setState("importing"); setError(""); setResult(null); setProgress(0);
    const totals = { inserted: 0, invalid: fixCount, open: 0, file: 0, skipped: [] };
    const notReady = checked.list.filter((r) => !r.status.ok);
    for (const r of notReady) totals.skipped.push({ n: r.n, reason: r.status.text, name: r.raw.customerName ?? "", mobile: r.raw.mobile ?? "" });
    const doneNs = new Set();
    try {
      for (let i = 0; i < ready.length; i += LEAD_IMPORT_BATCH) {
        if (stop.current) break;
        const part = ready.slice(i, i + LEAD_IMPORT_BATCH);
        const response = await fetch("/api/leads/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file: fileName, rows: part.map((r) => ({ n: r.n, ...r.raw })) }) });
        const j = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(j.error || "Saving failed");
        totals.inserted += j.inserted || 0;
        const skippedHere = new Map((j.skipped ?? []).map((s) => [s.n, s.reason]));
        for (const r of part) {
          const why = skippedHere.get(r.n);
          if (!why) { doneNs.add(r.n); continue; }
          const kind = kindOf(why);
          if (kind !== "invalid") totals[kind]++; else totals.invalid++;
          totals.skipped.push({ n: r.n, reason: why, name: r.raw.customerName ?? "", mobile: r.raw.mobile ?? "" });
        }
        setProgress(Math.min(i + LEAD_IMPORT_BATCH, ready.length));
      }
    } catch (e) {
      setError(`${e.message || "Import failed"}. ${fmt(totals.inserted)} leads were saved before this; they are removed from the table, so you can import the rest again.`);
    }
    // The imported rows leave the table; what is left (problems, skipped, not reached) can be corrected and imported again.
    if (doneNs.size) setRows((prev) => prev.filter((r) => !doneNs.has(r.n)));
    setResult({ ...totals, stopped: stop.current });
    setState("ready");
    if (totals.inserted) onDone?.();
  }

  const usableSheets = book?.sheets.filter((s) => !s.missing.length) ?? [];

  const renderCell = (r, c) => {
    const value = r.raw[c.key] ?? "";
    const bad = r.status.fields.includes(c.key);
    const empty = c.required && !String(value).trim();
    const props = {
      value, title: bad ? r.status.text : undefined, "aria-label": `${c.label}, row ${r.n}`, disabled: busy,
      className: `field ${bad || empty ? "ring-1 ring-red-400" : ""}`,
      style: { height: 32, fontSize: 12, padding: "0 8px", width: WIDTH[c.key] },
      onChange: (e) => edit(r.n, c.key, e.target.value),
      onBlur: c.key === "mobile" ? () => recheck(r.n) : undefined,
    };
    const choices = c.key === "branch" ? branches : c.allowed;
    if (choices) {
      const list = value && !choices.some((x) => x.toLowerCase() === String(value).trim().toLowerCase()) ? [value, ...choices] : choices;
      const match = list.find((x) => x.toLowerCase() === String(value).trim().toLowerCase()) ?? value;
      return (
        <select {...props} value={match} style={{ ...props.style, padding: "0 26px 0 8px" }}>
          <option value="">{c.required ? "Select (required)" : "—"}</option>
          {list.map((x) => <option key={x} value={x}>{x}{choices.includes(x) ? "" : " (not allowed)"}</option>)}
        </select>
      );
    }
    return <input type="text" {...props} placeholder={c.required ? "required" : ""} autoComplete="off" />;
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-600">
        Creates <span className="font-semibold text-slate-800">new leads</span> in <span className="font-semibold text-slate-800">Leads &gt; Open</span>, one lead per row. A mobile number that already has an open lead is not imported.
      </div>

      <div className="flex items-stretch gap-3">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3.5 hover:border-brand">
          <FileSpreadsheet size={22} className="shrink-0 text-brand" />
          <div className="min-w-0 flex-1">
            <input id="lead-import-file" type="file" accept=".xlsx,.csv" disabled={busy} className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-dark" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
            <div className="mt-1.5 text-xs text-slate-500">Excel (.xlsx) or CSV (.csv) · use the template so the headers match · the rows open below, ready to correct</div>
          </div>
        </label>
        <Button type="button" variant="ghost" className="shrink-0 self-center" disabled={busy} onClick={exportTemplate}><Download size={15} /> Export template</Button>
      </div>

      {state === "reading" && <div className="text-sm text-slate-500">Reading the file…</div>}
      {book && usableSheets.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Sheet</span>
          {usableSheets.map((s) => (
            <label key={s.path} className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${sheet === s.path ? "border-brand bg-brand-50 font-semibold text-brand-dark" : "cursor-pointer border-slate-200 text-slate-700"}`}>
              <input type="radio" name="lead-sheet" className="sr-only" value={s.path} disabled={busy} checked={sheet === s.path} onChange={() => { setSheet(s.path); loadSheet(book, s); }} />
              {s.name}
            </label>
          ))}
        </div>
      )}
      {book && !usableSheets.length && <div className="text-sm text-red-600">This file has no sheet with the required columns. Missing: {book.sheets[0]?.missing.join(", ")}. Use Export template.</div>}

      {/* Column guide: open until a file is chosen; afterwards the rows take its place (the button brings it back). */}
      {rows && <button type="button" className="text-xs font-medium text-brand-dark hover:underline" onClick={() => setShowGuide((v) => !v)}>{showGuide ? "Hide column guide" : "Show column guide (required / optional)"}</button>}
      {(!rows || showGuide) && (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Columns of the file</span>
            <span>{REQUIRED.length} required · {OPTIONAL.length} optional · the template has the same list on its Instructions sheet</span>
          </div>
          <div className="max-h-[34vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs font-semibold text-slate-500 shadow-[0_1px_0_#e2e8f0]">
                <tr><th className="px-3 py-2">Column</th><th className="px-3 py-2">Required?</th><th className="px-3 py-2">What to enter</th><th className="px-3 py-2">Example</th></tr>
              </thead>
              <tbody>
                {[...REQUIRED, ...OPTIONAL].map((c) => (
                  <tr key={c.key}>
                    <td className="border-t border-slate-100 px-3 py-1.5 align-top"><span className="font-mono text-xs text-slate-800">{c.column}</span><div className="text-xs text-slate-400">{c.label}</div></td>
                    <td className="border-t border-slate-100 px-3 py-1.5 align-top"><span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${c.required ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>{c.required ? "Required" : "Optional"}</span></td>
                    <td className="border-t border-slate-100 px-3 py-1.5 align-top text-xs text-slate-600">{c.allowed && <span className="font-medium text-slate-700">{c.allowed.join(" / ")}. </span>}{c.help}</td>
                    <td className="border-t border-slate-100 px-3 py-1.5 align-top font-mono text-xs text-slate-500">{c.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rows && checked && (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              {[["all", `All ${fmt(rows.length)}`], ["fix", `Needs fixing ${fmt(fixCount)}`], ["ready", `Ready ${fmt(checked.ready)}`]].map(([key, label]) => (
                <button key={key} type="button" onClick={() => { setFilter(key); setPage(1); }} className={`rounded-lg px-3 py-1 text-xs font-medium ${filter === key ? (key === "fix" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-dark") : "text-slate-600 hover:bg-white"}`}>{label}</button>
              ))}
            </div>
            <div className="text-xs text-slate-500">{fileName} · <span className="text-red-600">*</span> required · red = fix it · rows without a problem are imported{checking ? ` · checking mobile numbers ${fmt(checking.done)}/${fmt(checking.total)}…` : ""}</div>
          </div>
          <div className="max-h-[52vh] overflow-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-slate-500">
                  <th className="sticky top-0 z-10 bg-white px-2 py-2 shadow-[0_1px_0_#e2e8f0]">Row</th>
                  <th className="sticky top-0 z-10 min-w-[210px] bg-white px-2 py-2 shadow-[0_1px_0_#e2e8f0]">Check</th>
                  {LEAD_IMPORT_COLUMNS.map((c) => (
                    <th key={c.key} className="sticky top-0 z-10 whitespace-nowrap bg-white px-2 py-2 font-mono shadow-[0_1px_0_#e2e8f0]" title={c.required ? "Required" : "Optional"}>
                      {c.column}{c.required && <span className="ml-0.5 font-sans text-red-600">*</span>}
                    </th>
                  ))}
                  <th className="sticky top-0 z-10 bg-white px-2 py-2 shadow-[0_1px_0_#e2e8f0]"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody key={`${filter}-${cur}-${pageSize}`}>
                {shown.slice((cur - 1) * pageSize, cur * pageSize).map((r) => (
                  <tr key={r.n} className={r.status.ok ? "" : "bg-red-50/60"}>
                    <td className="border-t border-slate-100 px-2 py-1 text-xs tabular-nums text-slate-400">{r.n}</td>
                    <td className={`border-t border-slate-100 px-2 py-1 text-xs ${r.status.ok ? "font-medium text-emerald-700" : "text-red-600"}`}>{r.status.text}</td>
                    {LEAD_IMPORT_COLUMNS.map((c) => <td key={c.key} className="border-t border-slate-100 px-1.5 py-1">{renderCell(r, c)}</td>)}
                    <td className="border-t border-slate-100 px-1.5 py-1">
                      <button type="button" disabled={busy} onClick={() => removeRow(r.n)} title="Remove this row from the import" aria-label={`Remove row ${r.n}`} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <div className="py-10 text-center text-sm text-slate-400">{rows.length ? "No rows in this filter." : "No rows left."}</div>}
          </div>
          <TablePagination
            page={cur} pages={pages} pageSize={pageSize} total={shown.length} noun="rows"
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          />
        </div>
      )}

      {state === "importing" && (
        <div className="space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-full animate-pulse rounded-full bg-brand" /></div>
          <div className="text-sm text-slate-600">Importing… {fmt(progress)} of {fmt(checked?.ready)} rows sent</div>
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <div className="text-sm font-semibold text-slate-700">{result.stopped ? "Import stopped" : "Import finished"} <span className="font-normal text-slate-400">· the imported rows were removed from the table{rows?.length ? "; the rest can be corrected and imported again" : ""}</span></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[["Leads created", result.inserted, "text-emerald-700"], ["Not imported: needs fixing", result.invalid, result.invalid ? "text-amber-700" : "text-slate-700"], ["Not imported: open lead exists", result.open, result.open ? "text-amber-700" : "text-slate-700"], ["Not imported: repeated in file", result.file, result.file ? "text-amber-700" : "text-slate-700"]].map(([label, value, color]) => (
              <div key={label} className="rounded-xl border border-slate-200 px-3 py-2">
                <div className="text-xs text-slate-500">{label}</div>
                <div className={`text-lg font-semibold tabular-nums ${color}`}>{fmt(value)}</div>
              </div>
            ))}
          </div>
          {result.skipped.length > 0 && <Button type="button" variant="ghost" onClick={() => downloadSkipped(result.skipped)}><Download size={15} /> Download the rows not imported</Button>}
        </div>
      )}
      {error && <div className="text-sm font-medium text-red-600">{error}</div>}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {checked && state !== "importing" && <span className="mr-auto text-xs text-slate-500">{fmt(checked.ready)} ready{fixCount ? ` · ${fmt(fixCount)} need fixing (not imported until corrected)` : ""}</span>}
        {state === "importing"
          ? <Button type="button" variant="ghost" onClick={() => { stop.current = true; }}>Stop</Button>
          : <Button type="button" variant="ghost" onClick={onClose}>Close</Button>}
        <Button type="button" disabled={!checked?.ready || busy || !!checking} onClick={start}><Upload size={16} /> {state === "importing" ? "Importing…" : checking ? "Checking…" : `Import ${fmt(checked?.ready || 0)} ${checked?.ready === 1 ? "lead" : "leads"}`}</Button>
      </div>
    </div>
  );
}
