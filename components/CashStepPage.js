"use client";
import StepPage from "@/components/StepPage";
import { makeSimpleForm } from "@/components/steps/SimpleStepForm";
import PaymentReceivedForm from "@/components/steps/PaymentReceivedForm";
import { EXTRA_FIELDS } from "@/lib/loanFields";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

const baseColumns = [BASE.bp, BASE.village, BASE.productCode];

// Build each form once (module level) so its identity stays stable across renders.
const FORMS = {
  cashAskPayment: makeSimpleForm({
    stepKey: "cashAskPayment",
    statuses: ["Send For Approval"],
    // Optional: the date the customer promised to pay (shown on 90% Payment Received).
    extra: [{ key: "paymentDate", label: "Customer Payment Date", type: "date", optional: true }],
  }),
  cashPaymentReceived: PaymentReceivedForm,
  cashApproval: makeSimpleForm({ stepKey: "cashApproval", extra: EXTRA_FIELDS.cashApproval, remarkRequired: true }),
  cashDispatch: makeSimpleForm({ stepKey: "cashDispatch" }),
};

// One page of the Cash process. Each route file just names its step.
// Same table rules as every step: see components/stepColumns.js (OUT / CARRY).
export default function CashStepPage({ stepKey, title, subtitle }) {
  return (
    <StepPage
      stepKey={stepKey}
      title={title}
      subtitle={subtitle}
      columns={[...baseColumns, ...CARRY[stepKey]]}
      historyColumns={OUT[stepKey]}
      Form={FORMS[stepKey]}
      modalTitle={title}
    />
  );
}
