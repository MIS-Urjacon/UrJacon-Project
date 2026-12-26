"use client";
import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { MIS_REQUIRED, misRowMissing } from "@/lib/misFile";

const PAGE = 25;
const OPTIONAL = [
  ["portal_approval_date", "Portal approval date"],
  ["subsidy_redeem_date", "Subsidy redeem date"],
  ["subsidy_reference", "Subsidy reference"],
  ["central_disbursal_date", "Central disbursal date"],
  ["state_disbursal_date", "State disbursal date"],
];

// What the file needs: shown before a file is chosen.
export function MisColumnGuide() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm">
      <div className="font-semibold text-slate-800">Columns in the file</div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-slate-500">Required</span>
        {MIS_REQUIRED.map(([, header]) => (
          <span key={header} className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-xs text-rose-700">{header} <span className="text-rose-500">*</span></span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-slate-500">Optional</span>
        {OPTIONAL.map(([header]) => (
          <span key={header} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-600">{header}</span>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">The portal&apos;s own headings are matched by themselves: Consumer Number = bp_sc_number, Consumer Name = customer_name, Mobile No. = mobile_number, Current Status of Application = status.</p>
      <p className="mt-1 text-xs text-slate-500">A row with a blank required value is shown in an editable table after the file is chosen: fix it there, then upload.</p>
    </div>
  );
}

// Editable review of the rows of a MIS file that has blank required values. Rows that are complete can be uploaded
// at once (onUpload gets them); the others stay here to be corrected.
export default function MisReview({ fileName, rows, setRows, onUpload, onCancel, busy }) {
  const [tab, setTab] = useState("fix");
  const [page, setPage] = useState(0);
  const lines = useMemo(() => rows.map((row, index) => ({ row, index, missing: misRowMissing(row) })), [rows]);
  const bad = lines.filter((l) => l.missing.length);
  const ready = lines.length - bad.length;
  const list = tab === "all" ? lines : tab === "ready" ? lines.filter((l) => !l.missing.length) : bad;
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = list.slice(at * PAGE, at * PAGE + PAGE);
  const edit = (index, key, value) => setRows((old) => old.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
  const remove = (index) => setRows((old) => old.filter((_, i) => i !== index));
  const tabs = [["fix", "Needs fixing", bad.length], ["ready", "Ready", ready], ["all", "All", lines.length]];

  return (
    <div className="space-y-3 rounded-xl border border-amber-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 bg-amber-50 px-4 py-3">
        <div className="text-sm text-amber-900">
          <b>{fileName}</b>: {lines.length} rows. <b>{bad.length}</b> need fixing (a required value is blank, shown in red), <b>{ready}</b> are ready.
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 hover:border-slate-300">Cancel</button>
          <button type="button" disabled={busy || ready === 0} onClick={onUpload} className="h-9 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50">
            {busy ? "Uploading..." : `Upload ${ready} ready row${ready === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 px-4">
        {tabs.map(([key, label, count]) => (
          <button key={key} type="button" onClick={() => { setTab(key); setPage(0); }} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${tab === key ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand"}`}>
            {label} <span className="opacity-70">{count}</span>
          </button>
        ))}
      </div>
      <div className="overflow-x-auto px-4">
        <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-left text-[13px]">
          <thead>
            <tr className="text-slate-500">
              <th className="px-2 py-2 text-xs font-semibold">Row</th>
              {MIS_REQUIRED.map(([key, , label]) => <th key={key} className="px-2 py-2 text-xs font-semibold">{label} <span className="text-rose-500">*</span></th>)}
              <th className="px-2 py-2 text-xs font-semibold">Check</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ row, index, missing }) => (
              <tr key={index}>
                <td className="border-t border-slate-100 px-2 py-1.5 font-mono text-xs text-slate-400">{index + 2}</td>
                {MIS_REQUIRED.map(([key, , label]) => (
                  <td key={key} className="border-t border-slate-100 px-2 py-1.5">
                    <input value={row[key] ?? ""} onChange={(e) => edit(index, key, e.target.value)} aria-label={label}
                      className={`h-8 w-full min-w-[110px] rounded-md border px-2 text-[13px] outline-none ${missing.includes(key) ? "border-rose-400 bg-rose-50 ring-1 ring-rose-300" : "border-slate-200 focus:border-brand"}`} />
                  </td>
                ))}
                <td className={`whitespace-nowrap border-t border-slate-100 px-2 py-1.5 text-xs font-medium ${missing.length ? "text-rose-600" : "text-emerald-600"}`}>
                  {missing.length ? `Fill: ${missing.map((k) => MIS_REQUIRED.find((r) => r[0] === k)[2]).join(", ")}` : "OK"}
                </td>
                <td className="border-t border-slate-100 px-2 py-1.5">
                  <button type="button" title="Remove this row" onClick={() => remove(index)} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <div className="py-8 text-center text-sm text-slate-400">{tab === "fix" ? "Nothing left to fix." : "No rows."}</div>}
      </div>
      <div className="flex items-center justify-between px-4 pb-3 text-xs text-slate-500">
        <span>{list.length} rows · page {at + 1} of {pages}</span>
        <span className="flex gap-2">
          <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40">Previous</button>
          <button type="button" disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40">Next</button>
        </span>
      </div>
    </div>
  );
}
