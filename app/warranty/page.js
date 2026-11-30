"use client";

import StepPage from "@/components/StepPage";
import WarrantyForm from "@/components/steps/WarrantyForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

const columns = [BASE.bp, BASE.village, BASE.productCode, ...CARRY.warranty];

export default function WarrantyPage() {
  return (
    <StepPage
      stepKey="warranty"
      title="Warranty & Handover"
      subtitle="Closure · Step 31 · Clear the customer balance, complete the warranty by panel make and hand over the final document kit."
      columns={columns}
      historyColumns={OUT.warranty}
      Form={WarrantyForm}
      modalTitle="Warranty & Handover"
      modalWidth="max-w-4xl"
    />
  );
}
