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

// Width of one filter in the filter row.
export const FILTER_CELL = "min-w-0 flex-1 basis-36 lg:basis-0";

// The filter row of a table: one dropdown per def (options = def.options, else the given / derived ones), plus Clear.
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
  const fixed = def.options; // a fixed list is searched by the dropdown itself
  const searchRef = useRef(fixed ? null : searchOptions);
  useEffect(() => { searchRef.current = fixed ? null : searchOptions; }, [fixed, searchOptions]);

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

  const shown = fixed ?? matches ?? options;
  const choices = value && !shown.includes(value) ? [value, ...shown] : shown;
  return (
    <div className={FILTER_CELL}>
      <DropSelect
        variant="dropdown"
        menuMinWidth={220}
        {...(fixed ? {} : { searchable: true, searchValue: term, onSearchChange: setTerm, searchPlaceholder: `Search ${def.label}`, loading })}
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

export function InlineFilters({ defs, rows = [], filters, options: suppliedOptions, searchOptions, children }) {
  const derivedOptions = useMemo(
    () => Object.fromEntries(defs.map((d) => [d.key, [...new Set(rows.map((r) => String(d.get(r) ?? "")).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))])),
    [defs, rows]
  );
  const options = suppliedOptions ?? derivedOptions;
  const { values, set, reset, count } = filters;
  return (
    // All filters in one row of their own, at the bottom of the toolbar (they share its width; on a phone they wrap).
    <div className="order-last flex w-full min-w-0 basis-full flex-wrap items-center gap-2 lg:flex-nowrap">
      {children}
      {defs.map((d) => (
        <FilterDropdown key={d.key} def={d} value={values[d.key] ?? ""} set={set} options={options[d.key] ?? []} searchOptions={searchOptions} />
      ))}
      {count > 0 && (
        <button type="button" onClick={reset} className="inline-flex h-9 shrink-0 items-center gap-1 px-1 text-xs font-medium text-slate-500 transition-colors hover:text-rose-600">
          <X size={13} /> Clear
        </button>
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
