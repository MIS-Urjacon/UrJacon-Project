"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import DropSelect from "@/components/Select";

// Shared table filters (used by every list page).
//   defs: [{ key, label, type: "select" | "date", get: (row) => value }]
//     select: get() returns text; the options are the distinct values found in the rows.
//     date:   get() returns an ISO date / datetime; the filter is a From / To range (day precision, local time).
// useTableFilters(rows, defs, onChange) returns { values, set, reset, count, apply } where apply(rows) filters rows.

const dayOf = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function useTableFilters(defs, onChange) {
  const [values, setValues] = useState({});
  const set = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    onChange?.();
  };
  const reset = () => {
    setValues({});
    onChange?.();
  };
  const count = defs.reduce((n, d) => n + (d.type === "date" ? (values[`${d.key}From`] || values[`${d.key}To`] ? 1 : 0) : values[d.key] ? 1 : 0), 0);
  const apply = (rows) =>
    rows.filter((row) =>
      defs.every((d) => {
        if (d.type === "date") {
          const from = values[`${d.key}From`];
          const to = values[`${d.key}To`];
          if (!from && !to) return true;
          const day = dayOf(d.get(row));
          if (!day) return false;
          return (!from || day >= from) && (!to || day <= to);
        }
        const wanted = values[d.key];
        return !wanted || String(d.get(row) ?? "") === wanted;
      })
    );
  return { values, set, reset, count, apply };
}

// Filters shown inline next to the search box: one dropdown per def (options = distinct values in `rows`), plus Clear.
export async function fetchFilterOptions(endpoint, params, key, term, signal) {
  params.set("optionsOnly", "1");
  params.set("page", "1");
  params.set("pageSize", "100");
  params.delete(`filter.${key}`);
  params.set("optionField", key);
  params.set("optionQ", term);
  const response = await fetch(`${endpoint}?${params}`, { cache: "no-store", signal });
  return response.ok ? (await response.json()).filterOptions?.[key] ?? [] : [];
}

function FilterDropdown({ def, value, set, options, searchOptions }) {
  const [term, setTerm] = useState("");
  const [matches, setMatches] = useState(null);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef(searchOptions);
  useEffect(() => { searchRef.current = searchOptions; }, [searchOptions]);

  useEffect(() => {
    if (!term.trim() || !searchRef.current) {
      setMatches(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      const found = await searchRef.current(def.key, term.trim(), controller.signal).catch(() => []);
      if (!controller.signal.aborted) {
        setMatches(found);
        setLoading(false);
      }
    }, 250);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [def.key, term]);

  const shown = matches ?? options;
  const choices = value && !shown.includes(value) ? [value, ...shown] : shown;
  return (
    <div className="w-40 max-w-full">
      <DropSelect
        variant="dropdown"
        searchable
        searchValue={term}
        onSearchChange={setTerm}
        searchPlaceholder={`Search ${def.label}`}
        loading={loading}
        className="field h-9!"
        value={value}
        onChange={(e) => { set(def.key, e.target.value); setTerm(""); setMatches(null); }}
      >
        <option value="">{def.label}</option>
        {choices.map((option) => <option key={option} value={option}>{option}</option>)}
      </DropSelect>
    </div>
  );
}

export function InlineFilters({ defs, rows = [], filters, options: suppliedOptions, searchOptions }) {
  const derivedOptions = useMemo(
    () => Object.fromEntries(defs.map((d) => [d.key, [...new Set(rows.map((r) => String(d.get(r) ?? "")).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))])),
    [defs, rows]
  );
  const options = suppliedOptions ?? derivedOptions;
  const { values, set, reset, count } = filters;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 max-md:basis-full">
      {defs.map((d) => (
        <FilterDropdown key={d.key} def={d} value={values[d.key] ?? ""} set={set} options={options[d.key] ?? []} searchOptions={searchOptions} />
      ))}
      {count > 0 && (
        <button type="button" onClick={reset} className="inline-flex h-9 items-center gap-1 px-2 text-xs font-medium text-slate-500 transition-colors hover:text-rose-600">
          <X size={13} /> Clear
        </button>
      )}
    </div>
  );
}

// Extra filters of a table page (State, Branch, Dealer, Route, Payment Mode, Date range): a panel of labelled fields, opened from a
// "Filters" button next to the search box. defs: { key, label, options } (dropdown) or { key, label, type: "date" } (From / To range).
export function FilterPanel({ defs, filters }) {
  const { values, set, reset } = filters;
  const active = defs.some((d) => (d.type === "date" ? values[`${d.key}From`] || values[`${d.key}To`] : values[d.key]));
  return (
    <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:px-5">
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
        {defs.map((d) => (
          <div key={d.key} className={d.type === "date" ? "sm:col-span-2 lg:col-span-1 xl:col-span-2" : ""}>
            <div className="mb-1 text-xs text-slate-500" title={d.hint}>{d.label}</div>
            {d.type === "date" ? (
              <div className="flex items-center gap-2">
                <input type="date" aria-label={`${d.label} from`} className="field h-9! min-w-0 flex-1 text-sm" value={values[`${d.key}From`] ?? ""} max={values[`${d.key}To`] || undefined} onChange={(e) => set(`${d.key}From`, e.target.value)} />
                <span className="text-xs text-slate-400">to</span>
                <input type="date" aria-label={`${d.label} to`} className="field h-9! min-w-0 flex-1 text-sm" value={values[`${d.key}To`] ?? ""} min={values[`${d.key}From`] || undefined} onChange={(e) => set(`${d.key}To`, e.target.value)} />
              </div>
            ) : (
              <DropSelect variant="dropdown" className="field h-9!" value={values[d.key] ?? ""} onChange={(e) => set(d.key, e.target.value)}>
                <option value="">All</option>
                {(d.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
              </DropSelect>
            )}
          </div>
        ))}
      </div>
      {active && (
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={reset} className="inline-flex h-8 items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-rose-600"><X size={13} /> Clear all filters</button>
        </div>
      )}
    </div>
  );
}

// Search: matches every word typed against the VALUES of the record (names, numbers, dates, remarks...),
// never against field names or file links, so typing "village" or "status" does not match every row.
const haystacks = new WeakMap();
function collect(value, out, depth = 0) {
  if (value == null || depth > 6) return;
  if (typeof value === "string") {
    if (!value.startsWith("/api/files/") && value.length < 400) out.push(value);
  } else if (typeof value === "number") out.push(String(value));
  else if (Array.isArray(value)) value.forEach((v) => collect(v, out, depth + 1));
  else if (typeof value === "object") Object.values(value).forEach((v) => collect(v, out, depth + 1));
}
export function matchesQuery(row, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  let hay = haystacks.get(row);
  if (hay === undefined) {
    const out = [];
    collect(row, out);
    hay = out.join(" \n ").toLowerCase();
    haystacks.set(row, hay);
  }
  return words.every((w) => hay.includes(w));
}
