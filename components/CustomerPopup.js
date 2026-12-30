"use client";

import { useEffect, useState } from "react";
import CaseJourney from "@/components/CaseJourney";
import LeadJourney from "@/components/LeadJourney";
import WhatsAppLog from "@/components/WhatsAppLog";
import Modal from "@/components/Modal";
import { DetailsGrid } from "@/components/RowDetails";
import { DocumentList } from "@/components/steps/RowDocuments";
import { POPUP_WIDTH } from "@/lib/popup";

// The one popup of a customer row (case step pages and lead pages), opened by clicking the customer name:
// Update (the page's form; absent when there is nothing to do, e.g. History) · Details · Journey · WhatsApp.

export function CustomerLink({ row, onClick }) {
  // After an Owner Change the case carries the new name; hovering shows the earlier name(s).
  const earlier = (row.previousCustomerNames ?? []).map((item) => item?.name).filter(Boolean);
  return (
    <button type="button" onClick={onClick} title={earlier.length ? `Old name: ${earlier.join(" → ")}` : "Open"}
      className="text-left font-medium text-slate-900 underline-offset-2 hover:text-brand-dark hover:underline">
      {row.customerName || "—"}
    </button>
  );
}

export default function CustomerPopup({ row, onClose, title, subtitle, updateLabel = "Update", update, details = [], bodyClass }) {
  const [tab, setTab] = useState("");
  useEffect(() => { setTab(""); }, [row?.id]); // eslint-disable-line react-hooks/set-state-in-effect -- every opening starts on the first tab
  const isLead = Boolean(row?.id?.startsWith("L-"));
  const caseId = row ? (isLead ? row.convertedCaseId ?? "" : row.id) : "";
  const tabs = [...(update ? [["update", updateLabel]] : []), ["details", "Details"], ["journey", "Journey"], ["whatsapp", "WhatsApp"]];
  const active = tabs.some(([key]) => key === tab) ? tab : tabs[0][0];

  return (
    <Modal open={!!row} onClose={onClose} title={title} subtitle={subtitle} maxWidth={POPUP_WIDTH} bodyClass={bodyClass}
      tabs={
        <div role="tablist" className="flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 px-4 sm:px-7">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={active === key} onClick={() => setTab(key)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${active === key ? "border-brand-dark text-brand-dark" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              {label}
            </button>
          ))}
        </div>
      }>
      {row && (
        <>
          {/* The form stays mounted while another tab is shown, so nothing typed in it is lost. */}
          {update && <div className={active === "update" ? undefined : "hidden"}>{update}</div>}
          {active === "details" && (
            <>
              <DetailsGrid items={details} />
              {row.documents?.length > 0 && (
                <section className="mt-6 border-t border-slate-200 pt-4">
                  <h3 className="mb-3 text-sm font-medium text-slate-900">Documents ({row.documents.length})</h3>
                  <DocumentList key={row.id} row={row} />
                </section>
              )}
            </>
          )}
          {active === "journey" && (caseId ? <CaseJourney caseId={caseId} scroll={false} /> : <LeadJourney lead={row} />)}
          {active === "whatsapp" && <WhatsAppLog key={row.id} caseId={isLead ? "" : row.id} leadId={isLead ? row.id : ""} />}
        </>
      )}
    </Modal>
  );
}
