"use client";
import { useState } from "react";
import { ArrowDown, ChevronRight, Search } from "lucide-react";
import * as T from "@/components/tableStyles";
import { MobileCard, MobileCardList } from "@/components/MobileCards";
import { Card, count, Empty, Skeleton } from "@/components/dashboard/parts";

const CARDS_SHOWN = 6;

// One row per person. columns: [{ key, label, hint?, bar?, tone?, cell?(row), sort?(row) }] (numbers; `bar` draws the size behind the
// number). `detail(row)` = what opens under a row, when there is something to open.
export default function TeamTable({ title, note, rows, columns, detail, loading, everyone, empty }) {
  const [sort, setSort] = useState(columns[0].key);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState("");
  const [allCards, setAllCards] = useState(false); // phone: the first people, then "Show all"

  const valueOf = (column, row) => (column.sort ? column.sort(row) : row[column.key]) ?? 0;
  const sorter = columns.find((column) => column.key === sort) ?? columns[0];
  const shown = rows
    .filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => valueOf(sorter, b) - valueOf(sorter, a) || valueOf(columns[0], b) - valueOf(columns[0], a) || a.name.localeCompare(b.name));
  const max = Object.fromEntries(columns.filter((column) => column.bar).map((column) => [column.key, Math.max(1, ...rows.map((row) => row[column.key]))]));

  const cell = (column, row) => {
    if (column.cell) return column.cell(row);
    const value = row[column.key];
    if (!value) return <span className="text-slate-400">0</span>;
    return <span className={column.tone ? `font-medium ${T.TONE[column.tone]}` : "text-slate-800"}>{count(value)}</span>;
  };
  const person = (row) => (
    <span className="font-medium text-slate-900" title={row.sameName > 1 ? `${row.sameName} users have this name; the system keeps only the name, so they share this row.` : undefined}>
      {row.name}
      {row.sameName > 1 && <span className="ml-1.5 text-xs font-normal text-slate-500">{row.sameName} users</span>}
      {!row.active && <span className="ml-1.5 text-xs font-normal text-slate-500">Not active</span>}
    </span>
  );

  return (
    <Card title={title} note={note}>
      {everyone && (
        <div className="px-4 pt-3 sm:px-5">
          <label className={T.SEARCH}>
            <Search size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search person" aria-label="Search person" className={T.SEARCH_INPUT} />
          </label>
        </div>
      )}
      {loading ? <Skeleton rows={6} /> : !shown.length ? (
        <Empty>{query ? `No person matches "${query.trim()}".` : empty ?? "No pending or completed work in this period."}</Empty>
      ) : (
        <>
          <div className="mt-3 hidden overflow-auto rounded-b-xl border-t border-slate-200 md:block md:max-h-[560px]">
            <table className={T.TABLE}>
              <thead>
                <tr>
                  <th className={`${T.TH} ${T.PIN_FIRST} z-30`}>Person</th>
                  {columns.map((column) => (
                    <th key={column.key} className={`${T.TH} text-right`} aria-sort={sorter.key === column.key ? "descending" : undefined}>
                      <button type="button" onClick={() => setSort(column.key)} title={column.hint} className={`inline-flex items-center gap-1 ${sorter.key === column.key ? "text-slate-900" : "hover:text-slate-800"}`}>
                        {sorter.key === column.key && <ArrowDown size={12} />}{column.label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => {
                  const expandable = Boolean(detail && row.pages?.length);
                  const isOpen = expandable && open === row.name;
                  return [
                    <tr key={row.name} className={T.ROW}>
                      <td className={`${T.TD} ${T.PIN_FIRST} ${T.PIN_BG} z-10`}>
                        {expandable ? (
                          <button type="button" onClick={() => setOpen(isOpen ? "" : row.name)} aria-expanded={isOpen} className="flex items-center gap-1.5 text-left">
                            <ChevronRight size={14} className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-90" : ""}`} />{person(row)}
                          </button>
                        ) : person(row)}
                      </td>
                      {columns.map((column) => (
                        <td key={column.key} className={`${T.TD} ${T.NUM}`}>
                          {column.bar ? (
                            <span className="flex items-center justify-end gap-3">
                              <span className="flex h-2 w-16 justify-start" aria-hidden="true">
                                <span className="h-full rounded-r-[4px] bg-brand" style={{ width: row[column.key] ? `max(2px, ${(row[column.key] / max[column.key]) * 100}%)` : 0 }} />
                              </span>
                              <span className="min-w-9">{cell(column, row)}</span>
                            </span>
                          ) : cell(column, row)}
                        </td>
                      ))}
                    </tr>,
                    isOpen && <tr key={`${row.name}-pages`}><td colSpan={columns.length + 1} className="border-b border-slate-100 bg-slate-50 px-4 py-3">{detail(row)}</td></tr>,
                  ];
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 border-t border-slate-200 md:hidden">
            <MobileCardList>
              {(allCards ? shown : shown.slice(0, CARDS_SHOWN)).map((row) => (
                <MobileCard
                  key={row.name}
                  title={person(row)}
                  fields={columns.map((column) => ({ label: column.label, value: cell(column, row), num: true }))}
                  footer={detail && row.pages?.length ? (
                    <div className="w-full">
                      <button type="button" onClick={() => setOpen(open === row.name ? "" : row.name)} aria-expanded={open === row.name} className="inline-flex items-center gap-1 text-xs font-medium text-brand-dark">
                        {open === row.name ? "Hide pages" : "Page by page"}<ChevronRight size={13} className={open === row.name ? "-rotate-90" : "rotate-90"} />
                      </button>
                      {open === row.name && <div className="mt-2 overflow-x-auto">{detail(row)}</div>}
                    </div>
                  ) : null}
                />
              ))}
            </MobileCardList>
            {shown.length > CARDS_SHOWN && (
              <button type="button" onClick={() => setAllCards((v) => !v)} aria-expanded={allCards} className="h-11 w-full border-t border-slate-100 text-[13px] font-medium text-brand-dark">
                {allCards ? "Show less" : `Show all ${shown.length} people`}
              </button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
