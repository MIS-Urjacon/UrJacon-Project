"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import CaseJourney from "@/components/CaseJourney";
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
// caseId (optional, a case's id): adds a Journey tab next to Details with the case's timeline (read-only, loaded only when the tab is opened).
export function DetailsGrid({ items = [] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((c, i) => (
        <div key={`${c.label}-${i}`} className="min-w-0">
          <dt className="text-xs text-slate-500">{c.label}</dt>
          <dd className={`mt-0.5 break-words text-sm text-slate-800 ${c.mono ? "font-mono" : ""}`}>{c.value ?? <span className="text-slate-300">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DetailsModal({ open, onClose, title = "Details", subtitle, items = [], caseId = "" }) {
  const [tab, setTab] = useState("details");
  useEffect(() => { if (open) setTab("details"); }, [open, caseId]); // eslint-disable-line react-hooks/set-state-in-effect -- every opening starts on Details
  const journey = Boolean(caseId) && /^C-/.test(caseId);
  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-3xl" bodyClass="px-4 pb-5 sm:px-7 sm:pb-6">
      {open && journey && (
        <div className="sticky top-0 z-10 -mx-4 mb-4 bg-white px-4 pb-3 pt-4 sm:-mx-7 sm:px-7">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {[["details", "Details"], ["journey", "Journey"]].map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)}
                className={`rounded-md px-5 py-1.5 text-sm font-medium transition ${tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {open && journey && tab === "journey" && <CaseJourney caseId={caseId} scroll={false} />}
      {open && !(journey && tab === "journey") && <DetailsGrid items={items} />}
    </Modal>
  );
}
