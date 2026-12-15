"use client";

import StepPage from "@/components/StepPage";
import WarrantyForm from "@/components/steps/WarrantyForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

const columns = [BASE.bp, BASE.village, BASE.productCode, ...CARRY.warranty];

export default function WarrantyPage() {
  return (
    <StepPage
      stepKey="warranty"
      title="Warranty"
      subtitle="Closure · Complete the warranty by panel make. After this the case moves to Handover."
      columns={columns}
      historyColumns={OUT.warranty}
      Form={WarrantyForm}
      modalTitle="Warranty"
    />
  );
}
