"use client";
import StepPage from "@/components/StepPage";
import NameCheckForm from "@/components/steps/NameCheckForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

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
  ...CARRY.nameCheck,
];

export default function NameCheckPage() {
  return (
    <StepPage
      stepKey="nameCheck"
      title="Document Verification & Name Check"
      subtitle="Step 5 · Verify the documents received at Document Receive. Only verified cases move to Login PMSG."
      columns={columns}
      historyColumns={OUT.nameCheck}
      Form={NameCheckForm}
      modalTitle="Document Verification & Name Check"
      modalWidth="max-w-2xl"
    />
  );
}
