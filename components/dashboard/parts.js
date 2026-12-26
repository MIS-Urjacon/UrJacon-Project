"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import * as T from "@/components/tableStyles";

// Building blocks of the Dashboard: card, number tile, ranked bars, day columns.

export const count = (value) => Number(value ?? 0).toLocaleString("en-IN");
export const money = (value) => `₹${count(value)}`;

// A length of time in its two largest units: "3d 4h", "2h 10m", "8m".
export function duration(ms) {
  if (ms === null || ms === undefined) return "—";
  const minutes = Math.max(1, Math.round(ms / 60000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d) return h && d < 10 ? `${d}d ${h}h` : `${d}d`;
  if (h) return m ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

export const shortDate = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "—");

export function Card({ title, note, aside, children, className = "" }) {
  return (
    <section className={`${T.CARD} min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-medium text-slate-900">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
        </div>
        {aside && <div className="shrink-0 text-xs text-slate-500">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

// tone: "red" | "amber" | "green" colours only the icon; the number stays in the text colour.
const ICON_TONE = { red: "text-rose-600", amber: "text-amber-600", green: "text-emerald-600" };
export function Tile({ icon: Icon, label, value, note, tone, href, loading }) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-[13px] text-slate-500">
        <Icon size={15} className={`shrink-0 ${ICON_TONE[tone] ?? "text-slate-400"}`} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </div>
      {loading ? <div className="skeleton mt-2.5 h-7 w-20" /> : <div className="mt-1.5 text-[26px] font-semibold leading-8 tracking-tight text-slate-900">{value}</div>}
      <div className="mt-0.5 min-h-4 text-xs leading-4 text-slate-500">{loading ? "" : note}</div>
    </>
  );
  const box = `${T.CARD} block min-w-0 p-4`;
  return href ? <Link href={href} className={`${box} transition-colors hover:border-slate-300 hover:bg-slate-50`}>{body}</Link> : <div className={box}>{body}</div>;
}

export function Empty({ children }) {
  return <div className="px-4 py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function Skeleton({ rows = 5 }) {
  return <div className="space-y-3 p-4 sm:p-5" aria-hidden="true">{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton h-6 w-full" />)}</div>;
}

// Ranked horizontal bars, one hue. rows: [{ label, count, note?, href?, title? }]. The number is always written, so no tooltip is needed
// to read a value; `note` is the quieter text after the label.
export function BarList({ rows, limit = 10, empty = "Nothing to show" }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...rows.map((row) => row.count));
  const shown = open ? rows : rows.slice(0, limit);
  return (
    <div className="px-2 pb-3 pt-3 sm:px-3">
      {shown.map((row) => {
        const inside = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-slate-700">{row.label}{row.note && <span className="ml-2 text-xs text-slate-500">{row.note}</span>}</span>
              <span className="shrink-0 font-medium tabular-nums text-slate-900">{count(row.count)}</span>
            </div>
            <div className="mt-1.5 h-2 w-full">
              <div className="h-full rounded-r-[4px] bg-brand" style={{ width: row.count ? `max(3px, ${(row.count / max) * 100}%)` : 0 }} />
            </div>
          </>
        );
        const box = "block rounded-lg px-2 py-2";
        return row.href
          ? <Link key={row.label} href={row.href} title={row.title} className={`${box} transition-colors hover:bg-slate-50`}>{inside}</Link>
          : <div key={row.label} title={row.title} className={box}>{inside}</div>;
      })}
      {rows.length > limit && (
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-1 inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-brand-dark">
          {open ? "Show less" : `Show all ${rows.length}`}<ChevronRight size={13} className={open ? "-rotate-90" : "rotate-90"} />
        </button>
      )}
    </div>
  );
}

// A round scale: 0, half and top.
function scaleTop(max) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 4, 5, 6, 8, 10].find((n) => n * unit >= max);
  return step * unit;
}

const dayText = (day, options) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...options });

// One value per day, as columns or as a line (`line`). rows: [{ day, count }], what: the word after the number ("steps", "calls").
export function DayChart({ rows, what, line = false }) {
  const [active, setActive] = useState(null);
  const top = scaleTop(Math.max(0, ...rows.map((row) => row.count)));
  const every = Math.ceil(rows.length / 7);
  const current = active === null ? null : rows[active];
  const x = (index) => ((index + 0.5) / rows.length) * 100;
  const y = (value) => 100 - (value / top) * 100;
  const path = rows.map((row, index) => `${index ? "L" : "M"}${x(index)} ${y(row.count)}`).join(" ");
  return (
    <div className="px-4 pb-4 pt-5 sm:px-5">
      <div className="flex">
        <div className="relative mr-2 h-40 w-7 shrink-0 text-right text-[11px] tabular-nums text-slate-500" aria-hidden="true">
          <span className="absolute right-0 top-0 -translate-y-1/2">{count(top)}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{count(top / 2)}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
        </div>
        <div className="relative h-40 min-w-0 flex-1" onPointerLeave={() => setActive(null)}>
          <div className="absolute inset-x-0 top-0 border-t border-slate-100" />
          <div className="absolute inset-x-0 top-1/2 border-t border-slate-100" />
          <div className="absolute inset-x-0 bottom-0 border-t border-slate-200" />
          {line && (
            <>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-brand" aria-hidden="true">
                <path d={`${path} L${x(rows.length - 1)} 100 L${x(0)} 100 Z`} fill="currentColor" opacity="0.12" />
                <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
              {current && <div className="absolute inset-y-0 w-px bg-slate-300" style={{ left: `${x(active)}%` }} />}
              {rows.map((row, index) => (rows.length <= 7 || index === active || index === rows.length - 1) && (
                <span key={row.day} className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand" style={{ left: `${x(index)}%`, top: `${y(row.count)}%`, borderColor: "var(--surface, #fff)" }} aria-hidden="true" />
              ))}
            </>
          )}
          <div className="absolute inset-0 flex">
            {rows.map((row, index) => (
              <div
                key={row.day}
                tabIndex={0}
                role="img"
                aria-label={`${dayText(row.day, { day: "numeric", month: "long" })}: ${row.count} ${what}`}
                onPointerEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className={`flex h-full min-w-0 flex-1 items-end justify-center px-px outline-none ${line ? "" : "focus-visible:bg-slate-50"}`}
              >
                {!line && <div
                  className={`w-full max-w-6 rounded-t-[4px] bg-brand transition-opacity ${active !== null && active !== index ? "opacity-50" : ""}`}
                  style={{ height: row.count ? `max(2px, ${(row.count / top) * 100}%)` : 0 }}
                />}
              </div>
            ))}
          </div>
          {current && (
            <div
              className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-sm"
              style={{
                bottom: `calc(${Math.min(78, (current.count / top) * 100)}% + ${line ? 12 : 6}px)`,
                left: `${((active + 0.5) / rows.length) * 100}%`,
                transform: `translateX(${active < rows.length / 4 ? "-15%" : active > (rows.length * 3) / 4 ? "-85%" : "-50%"})`,
              }}
            >
              <span className="font-medium text-slate-900">{count(current.count)} {what}</span>
              <span className="ml-2 text-slate-500">{dayText(current.day, { weekday: "short", day: "numeric", month: "short" })}</span>
            </div>
          )}
        </div>
      </div>
      <div className="ml-9 mt-2 flex text-[11px] text-slate-500" aria-hidden="true">
        {rows.map((row, index) => (
          <div key={row.day} className="flex min-w-0 flex-1 justify-center">
            {/* the last day always has its label; the others every few days counted back from it */}
            {(rows.length - 1 - index) % every === 0 && <span className="whitespace-nowrap">{dayText(row.day, { day: "numeric", month: rows.length > 7 && index < rows.length - 1 ? undefined : "short" })}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
