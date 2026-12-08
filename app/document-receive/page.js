"use client";
import StepPage from "@/components/StepPage";
import DocumentReceiveForm from "@/components/steps/DocumentReceiveForm";
import { BASE, OUT } from "@/components/stepColumns";
import DirectDocumentButton from "@/components/steps/DirectDocumentButton";

// No Product Code and no Issue / Issue Type / Reported From columns and no Issue data tab here: every reported issue is
// handled from the Issues & Problems page (a case sent back with an issue still waits in Pending and opens the same popup).
const columns = [
  BASE.bp,
  BASE.village,
  BASE.branch,
  BASE.dealAmount,
  BASE.quotationRef,
  BASE.preferredMode,
  BASE.dealer,
  BASE.liaisoning,
  BASE.route,
];

export default function DocumentReceivePage() {
  return (
    <StepPage
      stepKey="documentReceive"
      title="Document Receive"
      subtitle="Step 4 · Receive Aadhaar, PAN, Passbook and Bijli Bill, record the name on each, mark Tata or Non-Tata and any correction. Reported issues also come back here. Only proper documents move to Document Verification."
      columns={columns}
      issuesInPending
      historyColumns={OUT.documentReceive}
      Form={DocumentReceiveForm}
      modalTitle="Document Receive"
      modalWidth="max-w-5xl"
      headerAction={({ reload, notify }) => <DirectDocumentButton onDone={(message) => { notify(message); reload(); }} />}
    />
  );
}
