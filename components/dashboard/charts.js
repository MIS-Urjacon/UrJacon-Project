"use client";
import { useState } from "react";
import Link from "next/link";
import { count, Empty } from "@/components/dashboard/parts";

// Round and vertical charts of the Dashboard. Colours: slots 1 to 4 in this order (checked for colour blindness on the light and the dark
// card); the dark values are in app/dark-mode.css. Every slice is also named with its number, so colour is never the only key.
const COLORS = ["var(--color-brand)", "var(--chart-2, #f47230)", "var(--chart-3, #257de0)", "var(--chart-4, #dc3c3d)"];

const colorOf = (row, index) => (row.label === "Other" ? "var(--color-slate-400)" : COLORS[index]);

const percent = (part, total) => {
  const share = total ? (part / total) * 100 : 0;
  return share > 0 && share < 1 ? "<1%" : `${Math.round(share)}%`;
};

// Keeps the largest `keep` rows and folds the rest into "Other", so a ring never has more than four slices.
export function withOther(rows, keep = 3) {
  if (rows.length <= keep + 1) return rows;
  return [...rows.slice(0, keep), { label: "Other", count: rows.slice(keep).reduce((sum, row) => sum + row.count, 0) }];
}

// Parts of a whole. rows: [{ label, count }] (up to 4). The middle shows the total, or the slice under the pointer.
export function Donut({ rows, what, empty = "Nothing to show" }) {
  const [active, setActive] = useState(null);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return <Empty>{empty}</Empty>;
  const R = 42;
  const around = 2 * Math.PI * R;
  const filled = rows.filter((row) => row.count).length;
  const gap = filled > 1 ? 1.6 : 0;
  const starts = rows.map((_, index) => (rows.slice(0, index).reduce((sum, row) => sum + row.count, 0) / total) * around);
  const current = active === null ? null : rows[active];
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-4 px-4 pb-5 pt-4 sm:px-5" onPointerLeave={() => setActive(null)}>
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          {rows.map((row, index) => row.count > 0 && (
            <circle
              key={row.label} cx="50" cy="50" r={R} fill="none" stroke={colorOf(row, index)} strokeWidth="12"
              strokeDasharray={`${Math.max(0.8, (row.count / total) * around - gap)} ${around}`} strokeDashoffset={-starts[index]}
              onPointerEnter={() => setActive(index)}
              className={`transition-opacity ${active !== null && active !== index ? "opacity-40" : ""}`}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-semibold tracking-tight text-slate-900">{count(current ? current.count : total)}</span>
          <span className="max-w-20 text-[11px] leading-tight text-slate-500">{current ? percent(current.count, total) : what}</span>
        </div>
      </div>
      <ul className="min-w-48 flex-1 text-[13px]">
        {rows.map((row, index) => (
          <li key={row.label} tabIndex={0} onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} className={`flex items-center gap-2 rounded-md px-1.5 py-1.5 outline-none ${active === index ? "bg-slate-50" : ""}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: colorOf(row, index) }} aria-hidden="true" />
            <span className="min-w-0 flex-1 text-slate-600">{row.label}</span>
            <span className="font-medium tabular-nums text-slate-900">{count(row.count)}</span>
            <span className="w-9 text-right text-xs tabular-nums text-slate-500">{percent(row.count, total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Half ring for one share out of 100%. `rest` = the other part, both are written below.
export function Gauge({ value, rest, label, restLabel, empty }) {
  const total = value + rest;
  if (!total) return <Empty>{empty}</Empty>;
  const arc = Math.PI * 42;
  return (
    <div className="px-4 pb-5 pt-4 sm:px-5">
      <div className="relative mx-auto w-52 max-w-full">
        <svg viewBox="0 0 100 54" className="w-full" role="img" aria-label={`${percent(value, total)} ${label.toLowerCase()}`}>
          <path d="M8 50 A42 42 0 0 1 92 50" fill="none" strokeWidth="11" className="stroke-slate-100" />
          <path d="M8 50 A42 42 0 0 1 92 50" fill="none" strokeWidth="11" stroke={COLORS[0]} strokeDasharray={`${(value / total) * arc} ${arc * 2}`} />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center text-[28px] font-semibold leading-8 tracking-tight text-slate-900">{percent(value, total)}</div>
      </div>
      <dl className="mt-4 grid grid-cols-2 divide-x divide-slate-100 text-center">
        <div><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 text-[15px] font-medium text-slate-900">{count(value)}</dd></div>
        <div><dt className="text-xs text-slate-500">{restLabel}</dt><dd className={`mt-0.5 text-[15px] font-medium ${rest ? "text-rose-600" : "text-slate-900"}`}>{count(rest)}</dd></div>
      </dl>
    </div>
  );
}

// A few named columns in a fixed order, the number on top of each. rows: [{ label, count, href }]
export function Columns({ rows }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div className="flex gap-1 px-3 pb-4 pt-5 sm:gap-2 sm:px-4">
      {rows.map((row) => (
        <Link key={row.label} href={row.href} className="group flex min-w-0 flex-1 flex-col rounded-lg px-0.5 pt-1 transition-colors hover:bg-slate-50">
          <div className="flex h-44 flex-col items-center justify-end border-b border-slate-200">
            <span className="mb-1 text-[13px] font-medium text-slate-900">{count(row.count)}</span>
            <div className="w-6 rounded-t-[4px] bg-brand" style={{ height: row.count ? `max(3px, ${(row.count / max) * 84}%)` : 0 }} />
          </div>
          <span className="min-h-10 px-0.5 pb-1 pt-2 text-center text-[11px] leading-tight text-slate-600 sm:text-xs sm:leading-tight">{row.label}</span>
        </Link>
      ))}
    </div>
  );
}
