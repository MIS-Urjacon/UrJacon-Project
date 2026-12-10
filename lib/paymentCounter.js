// Payment-received day counter. Once the money is in, every later page shows how many days have passed.
//   Loan: starts when Bank 70% is received (page First Installment / Bank 70%).
//   Cash: starts when 90% Payment Received is answered Yes.
// The day the money came is day 0 ("today"); the next calendar day (India time) shows "Day 1", and so on.
// Subsidy Cheque cases and cash cases that went through Director Approval have no payment moment, so no counter.
// Safe to import on the client and the server.

// Pages up to and including the payment page: the counter is not shown there.
const BEFORE_PAYMENT = [
  "documentReceive", "nameCheck", "login", "siteSurvey", "nameCorrection", "ownerChange", "agreementUpload",
  "paymentWorkStart", "janSamarth", "bankFileReady", "fileSubmission", "loanIssue", "firstInstallment",
  "cashAskPayment", "cashPaymentReceived",
];

const istDay = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};
const dayNumber = (day) => Date.UTC(...day.split("-").map((part, i) => Number(part) - (i === 1 ? 1 : 0))) / 86400000;

// { source, receivedAt, days } or null when no payment has been received yet.
export function paymentCounter(row, now = new Date()) {
  const steps = row?.steps ?? {};
  const mode = steps.paymentWorkStart?.cashOrLoan || steps.documentReceive?.paymentMode || row?.preferredPaymentMode;
  let source = "";
  let step = "";
  if (mode === "Loan" && steps.firstInstallment?.status === "done") { source = "Bank 70% received"; step = "firstInstallment"; }
  else if (mode === "Cash" && steps.cashPaymentReceived?.status === "done" && steps.cashPaymentReceived?.paymentReceived === "Yes") { source = "90% payment received"; step = "cashPaymentReceived"; }
  if (!step) return null;
  const receivedAt = row.schedule?.[step]?.actualDate || steps[step]?.submittedAt;
  const start = istDay(receivedAt);
  if (!start) return null;
  const days = Math.max(0, dayNumber(istDay(now)) - dayNumber(start));
  return { source, receivedAt, days };
}

// Lines for the popup of `stepKey` ([label, value] pairs, like importantDetails). Empty before the payment page.
export function paymentCounterItems(row, stepKey) {
  if (!stepKey || BEFORE_PAYMENT.includes(stepKey)) return [];
  const counter = paymentCounter(row);
  if (!counter) return [];
  const when = new Date(counter.receivedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return [
    ["Payment Received", `${counter.source} on ${when}`],
    ["Days Since Payment", counter.days === 0 ? "Received today (Day 0)" : `Day ${counter.days}`],
  ];
}

// Pages that show the counter column (every page after the payment page).
export const showsPaymentCounter = (stepKey) => Boolean(stepKey) && !BEFORE_PAYMENT.includes(stepKey);

// Table cell: { text: "Day 3" | "Today", title: "Bank 70% received on 09 Dec 2026" } or null before the payment.
export function paymentCounterCell(row) {
  const counter = paymentCounter(row);
  if (!counter) return null;
  const when = new Date(counter.receivedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return { text: counter.days === 0 ? "Today" : `Day ${counter.days}`, title: `${counter.source} on ${when}` };
}
