import { paymentCounterItems } from "@/lib/paymentCounter";
import { previousRemarkItems } from "@/lib/previousRemark";

// The important details shown at the top of the case popups, and the payment message sent to the
// customer from Ask 90% Payment. Safe to import on the client and the server.

const money = (value) => (Number(value) > 0 ? `₹${Number(value).toLocaleString("en-IN")}` : "");

export const ninetyPercent = (row) => Math.round((Number(row?.dealAmount) || 0) * 0.9);

const entityName = (row) => (/tuskin/i.test(row?.quotationEntity ?? "") ? "Tuskin" : "UrjaCon");

// The message the customer receives with the payment details.
export function paymentMessage(row) {
  const price = Number(row.dealAmount) || 0;
  const ninety = ninetyPercent(row);
  const kw = Number(row.kwWanted) || 0;
  return [
    `Dear ${row.customerName || "Customer"},`,
    `Thank you for choosing ${entityName(row)}. Your ${kw ? `${kw} kW ` : ""}rooftop solar system is ready for dispatch.`,
    "",
    `BP SC Number: ${row.bpScNumber || "-"}`,
    row.quotationReference ? `Quotation: ${row.quotationReference}` : "",
    `System price: ${money(price) || "-"}`,
    `Please pay 90% (${money(ninety) || "-"}) before dispatch.`,
    `The balance ${money(price - ninety) || "-"} is payable after installation.`,
    "",
    "Please send the payment confirmation on this chat after paying.",
    `Team ${entityName(row)}`,
  ].filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n");
}

const CASH_STEPS = ["cashAskPayment", "cashPaymentReceived", "cashApproval", "cashReceipt", "dispatch", "cashDispatch"];
const LOAN_STEPS = ["bankFileReady", "fileSubmission", "loanIssue", "firstInstallment", "receiveDp", "cashReceipt", "dispatch"];

export const PAYMENT_PRICE_STEPS = [
  "paymentWorkStart", "janSamarth", ...LOAN_STEPS, ...CASH_STEPS,
];

// System price is available during the payment processes and final closure.
export const PRICE_STEPS = [
  ...PAYMENT_PRICE_STEPS,
  "finalBankFile", "finalBankPayment", "subsidyRedeem", "subsidyDisbursal", "chequeDeposit", "balanceClearance", "warranty",
];

// Pairs of [label, value] for the popup of `stepKey`; empty values are dropped by <CaseDetails>.
export function importantDetails(row, stepKey) {
  const kw = Number(row.kwWanted) || 0;
  const steps = row.steps ?? {};
  const mode = steps.paymentWorkStart?.cashOrLoan || steps.documentReceive?.paymentMode || row.preferredPaymentMode;
  const items = [
    ["Mobile", row.mobile],
    ["Address", [row.address || row.village, row.state].filter(Boolean).join(", ")],
    ["System", kw ? [`${kw} kW`, row.quotationGridType, row.quotationDcrType].filter(Boolean).join(" · ") : ""],
    ["System Price", PRICE_STEPS.includes(stepKey) ? money(row.dealAmount) : ""],
    ["Payment Mode", mode],
  ];
  // The reason of the last correction found at Document Verification stays visible on the pages the case goes through after it.
  const correction = row.correctionHistory?.at(-1);
  if (correction && ["nameCorrection", "ownerChange", "login", "agreementUpload"].includes(stepKey)) {
    items.unshift(["Correction Reason", correction.reason], ["Correction Type", correction.type]);
    if (correction.documents?.length) items.splice(2, 0, ["Correction Documents", correction.documents.join(", ")]);
  }
  // The bank rejected the loan at PHS & Loan Decision and the case came back here: its reason stays visible on JanSamarth.
  const rejected = row.loanRejections?.at(-1);
  if (rejected && stepKey === "janSamarth") {
    items.unshift(["Loan Rejection Reason", rejected.reason], ["Rejected By Bank", [rejected.bank, rejected.branch].filter(Boolean).join(", ")]);
  }
  // The JE rejected the site inspection and the case came back to Inspection Pending: the correction to make stays visible there
  // (and on the Meter Installation / JE pages that follow it again).
  const jeRejected = row.jeRejections?.at(-1);
  if (jeRejected && ["inspectionFile", "meterInspection", "jeInspection"].includes(stepKey)) {
    items.unshift(["JE Correction Remark", jeRejected.remark], ["JE Rejected By", jeRejected.by]);
  }
  if (CASH_STEPS.includes(stepKey) && mode !== "Loan") {
    items.push(["90% Amount", money(ninetyPercent(row))]);
    items.push(["Balance (10%)", money((Number(row.dealAmount) || 0) - ninetyPercent(row))]);
    // What the customer said at Ask 90% Payment: the date he gave and the remark, shown on 90% Payment Received.
    if (stepKey === "cashPaymentReceived") {
      const ask = steps.cashAskPayment;
      if (ask?.paymentDate) items.push(["Customer Payment Date", new Date(`${ask.paymentDate}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })]);
      items.push(["Ask Payment Remark", ask?.remark]);
    }
    if (steps.cashPaymentReceived?.paymentReceived) items.push(["90% Received", steps.cashPaymentReceived.paymentReceived]);
    const sent = row.paymentDetailsSent ?? [];
    if (sent.length) items.push(["Payment Details Sent", new Date(sent.at(-1).at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })]);
  }
  if (LOAN_STEPS.includes(stepKey) && mode === "Loan") {
    const fs = steps.bankFileReady?.bank ? steps.bankFileReady : steps.fileSubmission;
    // File Submission in Bank shows Bank Name and Branch Name as their own lines; other steps keep the one-line Bank.
    if (stepKey === "fileSubmission") {
      items.push(["Bank Name", fs?.bank]);
      items.push(["Branch Name", fs?.bankBranch]);
    } else items.push(["Bank", fs?.bank ? [fs.bank, fs.bankBranch].filter(Boolean).join(", ") : ""]);
    items.push(["Bank Quotation", money(fs?.bankQuotation)]);
    const price = Number(row.dealAmount) || 0;
    const bank70 = Number(steps.firstInstallment?.amount) || 0;
    if (stepKey === "firstInstallment") items.push(["70% of System Price", money(Math.round(price * 0.7))]);
    items.push(["Bank 70% Received", money(bank70)]);
    // Down Payment: the bank's 70% is already collected, so what is left to collect is shown here.
    if (stepKey === "receiveDp") items.push(["Balance after Bank 70%", money(Math.max(0, price - bank70))]);
    else items.push(["Down Payment", money(steps.receiveDp?.amount)]);
  }
  if (["dispatch", "cashDispatch"].includes(stepKey)) {
    const survey = steps.siteSurvey;
    items.push(["Cash Receipt", steps.cashReceipt?.receiptStatus]);
    items.push(["Survey List", survey?.status === "done" ? `Done · ${survey.surveyorName || ""}`.replace(/ · $/, "") : "Pending"]);
    // The remark written at Document Receive travels with the case to Dispatch.
    if (steps.documentReceive?.remark) items.push(["Document Receive Remark", steps.documentReceive.remark]);
  }
  // Dispatch is one page for every mode: a Subsidy Cheque case also shows its cheques and the balance received.
  if (stepKey === "dispatch" && mode === "Subsidy Cheque") {
    const cheque = steps.subsidyChequeReady;
    items.push(["Central Cheque No.", cheque?.centralChequeNo]);
    items.push(["State Cheque No.", cheque?.stateChequeNo]);
    items.push(["Balance Received", money(cheque?.balanceReceived)]);
  }
  // The cash taken on top of the loan (optional, set at Document Receive) is shown where the money is received and at Dispatch.
  if (["cashReceipt", "dispatch", "cashDispatch"].includes(stepKey) && Number(steps.documentReceive?.additionalCash) > 0) {
    items.push(["Additional Cash Receipt", money(steps.documentReceive.additionalCash)]);
  }
  if (stepKey === "meterInspection") {
    const leadDate = row.leadDate || row.timestamp;
    items.push(["Lead Source", row.leadSource]);
    items.push(["Lead Date", leadDate ? new Date(leadDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""]);
  }
  if (stepKey === "bankFileReady") items.push(["Assignee", row.assigneesLabel]);
  // Loan: counts from Bank 70% received. Cash: counts from 90% Payment Received = Yes. Shown on every page after that.
  items.push(...paymentCounterItems(row, stepKey));
  items.push(["PMSG Application No.", steps.login?.applicationNo]);
  // The remark of the page the case came from (not repeated when it is already listed above).
  for (const [label, value] of previousRemarkItems(row, stepKey)) {
    if (!items.some(([name]) => name === label)) items.push([label, value]);
  }
  return items;
}
