"use client";

import { Eye } from "lucide-react";
import Modal from "@/components/Modal";
import * as T from "@/components/tableStyles";

// The eye icon of a table row and the popup that shows every column of that row.
// Used by every table page (case steps, Leads, Lead Tracker, Quotation, Issues & Problems).

// Width of the pinned Details column (it sits right after Action, before Customer).
export const DETAILS_W = 48;
export const detailsStyle = (left) => ({ left, width: DETAILS_W, minWidth: DETAILS_W, maxWidth: DETAILS_W });

export function DetailsButton({ onClick, name }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Details of ${name || "row"}`} title="All details" className={`${T.ROW_BUTTON} w-8 justify-center px-0!`}>
      <Eye size={14} />
    </button>
  );
}

// items: [{ label, value (node), mono? }]
export function DetailsModal({ open, onClose, title = "Details", subtitle, items = [] }) {
  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-3xl">
      {open && (
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c, i) => (
            <div key={`${c.label}-${i}`} className="min-w-0">
              <dt className="text-xs text-slate-500">{c.label}</dt>
              <dd className={`mt-0.5 break-words text-sm text-slate-800 ${c.mono ? "font-mono" : ""}`}>{c.value ?? <span className="text-slate-300">—</span>}</dd>
            </div>
          ))}
        </dl>
      )}
    </Modal>
  );
}
