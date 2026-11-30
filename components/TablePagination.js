"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import DropSelect from "@/components/Select";
import { TABLE_PAGE_SIZES } from "@/lib/tablePagination";

const pageButton =
  "flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white";

export default function TablePagination({ page, pages, pageSize, total, noun = "results", onPageChange, onPageSizeChange }) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-slate-500">
      <div className="tabular-nums">{total ? `${from}–${to} of ${total}` : `No ${noun}`}</div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">Rows</span>
        <DropSelect
          variant="dropdown"
          aria-label="Rows per page"
          className="h-8 min-w-20 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700"
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {TABLE_PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
        </DropSelect>
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className={pageButton}><ChevronLeft size={16} /></button>
        <span className="px-1 tabular-nums text-slate-700">{page} / {pages}</span>
        <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onPageChange(page + 1)} className={pageButton}><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}
