"use client";

import { useCallback } from "react";
import { FileImage, FileText } from "lucide-react";
import LeadPipelinePage from "@/components/leads/LeadPipelinePage";
import QuotationForm from "@/components/leads/QuotationForm";
import QuotationWorkspace from "@/components/leads/QuotationWorkspace";
import { DateCell, Pill } from "@/components/ui";
import { quotationRecords, quotationSends } from "@/lib/quotation";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const HISTORY_COLUMNS = [
  { key: "quotation", label: "Quotation Ref.", mono: true, render: (row) => row.quotationReference || null },
  { key: "quotationStatus", label: "Quotation Status", render: (row) => <Pill color={row.quotationStatus === "sent" ? "green" : "amber"}>{row.quotationStatus === "sent" ? "Sent" : "Draft"}</Pill> },
  { key: "quotationCreatedAt", label: "Quotation Created", render: (row) => <DateCell value={row.quotationCreatedAt} /> },
  // How many times a quotation went to this customer (first send + every revision), like the Lead Tracker interactions.
  { key: "quotations", label: "Quotations Made", num: true, render: (row) => quotationRecords(row).length || null },
  { key: "kwQuoted", label: "kW Quoted", render: (row) => [...new Set(quotationRecords(row).map((r) => r.kw).filter(Boolean))].map((kw) => `${kw} kW`).join(", ") || null },
  { key: "timesSent", label: "Times Sent", num: true, render: (row) => quotationSends(row).length || null },
  { key: "lastSent", label: "Last Sent", render: (row) => <DateCell value={quotationSends(row).at(-1)?.sentAt} /> },
  { key: "lastSentBy", label: "Last Sent By", render: (row) => quotationSends(row).at(-1)?.sentBy || null },
  { key: "amount", label: "Amount", num: true, render: (row) => money(row.dealAmount) },
  { key: "image", label: "Quotation File", render: (row) => <QuotationFile file={row.quotationFiles?.[0]} /> },
];

function QuotationFile({ file }) {
  if (!file) return <span className="text-slate-400">Not uploaded</span>;
  return <a href={file.url} target="_blank" rel="noreferrer" title={file.name || "Open quotation"} aria-label={file.name ? `Open ${file.name}` : "Open quotation"} className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:border-brand">
    {file.url.endsWith(".pdf") ? <FileText size={16} /> : <FileImage size={16} />}
  </a>;
}

export default function QuotationPage() {
  // Pending = leads a quotation can be made for: open, with a BP SC Number, no sent quotation yet (a
  // draft or a started revision stays here too).
  const filter = useCallback((row) => row.status === "open" && row.quotationStatus !== "sent" && Boolean(row.bpScNumber), []);
  const historyFilter = useCallback((row) => Boolean(row.quotationStatus && row.quotationCreatedAt), []);
  // An open lead whose quotation is sent can be revised (History > Revise opens it in Pending).
  const canRevise = useCallback((row) => (row.status === "open" || row.status === "quotation") && row.quotationStatus === "sent", []);
  return <LeadPipelinePage title="Quotation Sent" subtitle="Step 3 · Choose a BP SC Number to fill the quotation with that lead's details, then Submit to send it to the customer. To correct a sent one, use Revise in History. A quotation is separate from Lead Tracker: it does not move the lead, and the price of the case is set at Document Receive." filter={filter} historyFilter={historyFilter} historyColumns={HISTORY_COLUMNS} Form={QuotationForm} PendingView={QuotationWorkspace} canRevise={canRevise} canNewQuote modalTitle="Create, send and track quotation" />;
}
