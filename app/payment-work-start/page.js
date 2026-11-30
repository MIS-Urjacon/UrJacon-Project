"use client";
import StepPage from "@/components/StepPage";
import PaymentWorkStartForm from "@/components/steps/PaymentWorkStartForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

const columns = [BASE.bp, BASE.village, BASE.productCode, ...CARRY.paymentWorkStart];

export default function PaymentWorkStartPage() {
  return (
    <StepPage
      stepKey="paymentWorkStart"
      title="Payment Work Start"
      subtitle="Opens with the Survey List after Login PMSG · Start the payment process by confirming Cash or Loan, work status and corridor."
      columns={columns}
      historyColumns={OUT.paymentWorkStart}
      Form={PaymentWorkStartForm}
      modalTitle="Payment Work Start"
    />
  );
}
