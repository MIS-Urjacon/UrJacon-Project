"use client";
import { useCallback } from "react";
import LeadPipelinePage from "@/components/leads/LeadPipelinePage";
import CallTrackerForm from "@/components/leads/CallTrackerForm";
import { visitHistory } from "@/lib/leadConstants";
import { quotationRevNo } from "@/lib/quotation";
import QuoteButton from "@/components/steps/QuoteButton";
import { DateCell, isBeforeToday } from "@/components/ui";
import { clip, text, EMPTY } from "@/components/leads/LeadTable";

const shortDate = (value) => (value ? new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) : "");
const visitTitle = (lead) => visitHistory(lead).map((v, i) => `${i + 1}. ${v.visitBy} · ${shortDate(v.plannedFor) || "-"} · ${v.result || "Pending"}`).join("\n");

// Shown near the front of the table, right after Mobile.
const FRONT_COLUMNS = [
  { key: "village", label: "Village", render: (lead) => clip(lead.village) },
  // Planned Date follows the next follow-up: when the follow-up date changes, this changes with it (a new lead: its created date).
  // Red once its day has passed.
  { key: "planned", label: "Planned Date", render: (lead) => { const planned = lead.nextFollowUp || lead.timestamp; return <DateCell value={planned} late={isBeforeToday(planned)} />; } },
];
const EXTRA_COLUMNS = [
  { key: "bp", label: "BP SC Number", mono: true, render: (lead) => text(lead.bpScNumber) },
  { key: "quotation", label: "Quotation", render: (lead) => <QuotationCell lead={lead} /> },
  { key: "state", label: "State", render: (lead) => text(lead.state) },
  { key: "brand", label: "Brand", render: (lead) => text(lead.brand) },
  { key: "connectionType", label: "Connection Type", render: (lead) => text(lead.connectionType) },
  { key: "productInterested", label: "Product Type", render: (lead) => text(lead.productInterested) },
  { key: "pricing", label: "Pricing", render: (lead) => clip(lead.pricing) },
  { key: "remark", label: "Remark", render: (lead) => clip(lead.remark) },
  { key: "outcome", label: "Last Outcome", render: (lead) => clip(lead.outcome) },
  // Who is going for the visit now (or went last), when, and the number of visits so far.
  {
    key: "visitBy",
    label: "Visit By",
    render: (lead) => {
      const visits = visitHistory(lead);
      if (!visits.length) return EMPTY;
      const name = lead.visitBy || visits.at(-1).visitBy;
      return <span className={lead.visitBy ? "font-medium text-amber-800" : "text-slate-700"} title={visitTitle(lead)}>{name}</span>;
    },
  },
  {
    key: "visitStatus",
    label: "Visit Status",
    render: (lead) => {
      const visits = visitHistory(lead);
      if (!visits.length) return EMPTY;
      return <span className="tabular-nums" title={visitTitle(lead)}>{lead.visitBy ? `Visit ${shortDate(lead.nextFollowUp) || "pending"}` : `Last: ${visits.at(-1).result || "done"}`}</span>;
    },
  },
  { key: "visits", label: "Visits", num: true, render: (lead) => visitHistory(lead).length || EMPTY },
];

// Only the quotation icon, and only once the quotation was sent: it opens the quotation (the Sent status is shown
// inside the popup). Nothing else in Lead Tracker depends on it.
function QuotationCell({ lead }) {
  if (lead.quotationStatus !== "sent") return EMPTY;
  const revision = quotationRevNo(lead) > 0 ? ` (R${quotationRevNo(lead)})` : "";
  return <QuoteButton iconOnly row={lead} title={revision ? `Latest Quotation${revision}` : "Quotation sent"} />;
}

// Lead Tracker does not show quotation state: quotations are a separate page.
const callStageLabel = (lead) => (lead.leadStage === "documentsReady" ? "Documents ready" : lead.leadStage === "new" ? "New lead" : "Contacted");

// Lead Tracker and its two follow-up pages: the same table and popup, the server picks the leads of `view`.
export default function LeadTrackerView({ title, view }) {
  // Every open lead waits here until the customer gives documents (then it goes to Document Receive).
  const filter = useCallback((row) => ["new", "contacted", "quotation", "documentsReady"].includes(row.leadStage), []);
  return <LeadPipelinePage title={title} pageSlug="call-tracker" view={view} filter={filter} frontColumns={FRONT_COLUMNS} extraColumns={EXTRA_COLUMNS} Form={CallTrackerForm} stageLabel={callStageLabel} modalTitle="Record call outcome" />;
}
