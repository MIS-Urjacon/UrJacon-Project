"use client";
import StepPage from "@/components/StepPage";
import DocumentReceiveForm from "@/components/steps/DocumentReceiveForm";
import { Pill } from "@/components/ui";
import { BASE, OUT } from "@/components/stepColumns";

const issueTitle = (row) => `${row.issue.type} · ${row.issue.fromLabel}\n${row.issue.description}\nBy ${row.issue.reportedBy}`;
const columns = [
  BASE.bp,
  BASE.village,
  BASE.branch,
  BASE.productCode,
  BASE.dealAmount,
  BASE.quotationRef,
  BASE.preferredMode,
  BASE.dealer,
  BASE.liaisoning,
  BASE.route,
  // The full description is in the Update popup (and in the tooltip here).
  { label: "Issue", cell: (row) => (row.issue ? <span title={issueTitle(row)}><Pill color={row.issue.open ? "red" : "green"}>{row.issue.open ? "Issue open" : "Resolved"}</Pill></span> : null) },
  { label: "Issue Type", cell: (row) => (row.issue ? <span className="block max-w-[220px] truncate" title={issueTitle(row)}>{row.issue.type}</span> : null) },
  { label: "Reported From", cell: (row) => row.issue?.fromLabel || null },
];

export default function DocumentReceivePage() {
  return (
    <StepPage
      stepKey="documentReceive"
      title="Document Receive"
      subtitle="Step 4 · Receive Aadhaar, PAN, Passbook and Bijli Bill, record the name on each, mark Tata or Non-Tata and any correction. Reported issues also come back here. Only proper documents move to Document Verification."
      columns={columns}
      showIssueTab
      historyColumns={OUT.documentReceive}
      Form={DocumentReceiveForm}
      modalTitle="Document Receive"
      modalWidth="max-w-5xl"
    />
  );
}
