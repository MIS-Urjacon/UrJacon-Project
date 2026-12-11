"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import * as T from "@/components/tableStyles";

// Phone view of a data table: one card per row instead of a wide table (shown below the md breakpoint only,
// the table itself is hidden there). The same columns, the same cell renderers; nothing is dropped.
//
//   <MobileCardList>           wrapper, md:hidden
//     <MobileCard title sub badge fields footer selected checkbox />
//   fields: [{ label, value, num?, mono?, tone? }]  (value is already the rendered cell)

const FIRST_FIELDS = 6; // the rest sits behind "Show all details"

export function MobileCardList({ children }) {
  return <div className="divide-y divide-slate-100 md:hidden">{children}</div>;
}

export function MobileCardSkeleton({ count = 4 }) {
  return (
    <div className="divide-y divide-slate-100 md:hidden" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 px-4 py-4">
          <div className="skeleton h-4 w-2/3" />
          <div className="grid grid-cols-2 gap-3">
            <div className="skeleton h-8 w-full" />
            <div className="skeleton h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MobileCard({ title, sub, badge, documents, fields, footer, checkbox, selected = false, highlight = false, issue = false, firstFields = FIRST_FIELDS }) {
  const [open, setOpen] = useState(false);
  const shown = open ? fields : fields.slice(0, firstFields);
  const hidden = fields.length - shown.length;
  return (
    <div className={`px-4 py-3.5 ${issue ? (selected ? "bg-rose-100" : "bg-rose-50") : selected ? "bg-brand-50/60" : highlight ? "bg-yellow-50" : ""}`}>
      <div className="flex items-start gap-3">
        {checkbox && <div className="pt-0.5">{checkbox}</div>}
        <div className="min-w-0 flex-1">
          <div className="break-words text-[14px] leading-snug">{title}</div>
          {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>
      {documents && (
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="text-[11px] text-slate-500">Documents</span>
          {documents}
        </div>
      )}
      {fields.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {shown.map((f, i) => (
            <div key={`${f.label}-${i}`} className="min-w-0">
              <dt className="text-[11px] text-slate-500">{f.label}</dt>
              <dd className={`mt-0.5 break-words text-[13px] text-slate-800 ${f.num ? "tabular-nums" : ""} ${f.mono ? T.MONO : ""} ${f.tone ? T.TONE[f.tone] : ""}`}>
                {f.value ?? <span className="text-slate-300">—</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {fields.length > firstFields && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-brand-dark"
          aria-expanded={open}
        >
          {open ? "Show less" : `Show all details (+${hidden})`}
          <ChevronDown size={14} className={open ? "rotate-180" : ""} />
        </button>
      )}
      {footer && <div className="mt-3 flex flex-wrap items-center gap-2">{footer}</div>}
    </div>
  );
}
