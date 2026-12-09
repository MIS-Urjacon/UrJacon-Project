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
      subtitle="Step 4 · Upload the received documents and the Terrace geotag photo, and write the name printed on each. The check is done at Document Verification. Reported issues and corrections also come back here."
      columns={columns}
      issuesInPending
      historyColumns={OUT.documentReceive}
      Form={DocumentReceiveForm}
      modalTitle="Document Receive"
      headerAction={({ reload, notify }) => <DirectDocumentButton onDone={(message) => { notify(message); reload(); }} />}
    />
  );
}
