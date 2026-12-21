import { notify } from "@/lib/whatsapp/send";
import { ninetyPercent } from "@/lib/caseDetails";
import { readUsers } from "@/lib/users";

// Which WhatsApp message a step submit sends (the sheet "Whatsapp messages templates wrt stages"). Called by
// POST /api/cases/[id]/submit after the case is saved; `row` is the saved case, `hold` / `data` the validated result.
// Nothing here can stop or fail the step: notify() never throws.

const num = (v) => Number(v) || 0;

// "PAN Card, Aadhaar: Name Correction - the name differs" for the Name Correction / Owner Change / document messages.
function correctionDetail(row) {
  const last = (row.correctionHistory ?? []).at(-1);
  if (!last) return "";
  const docs = Array.isArray(last.documents) ? last.documents.map((d) => d?.label ?? d?.name ?? d).filter(Boolean).join(", ") : String(last.documents ?? "");
  return [docs && `${docs}:`, last.type, last.reason && `- ${last.reason}`].filter(Boolean).join(" ");
}

// Who arranges the smart meters: the active user named Satyam (his mobile number is in Settings > Users), or
// SMART_METER_WHATSAPP_MOBILE in .env when no such user has one.
async function smartMeterContact() {
  try {
    const users = await readUsers();
    const user = users.find((u) => u.active !== false && /^satyam/i.test(String(u.name ?? "").trim()) && u.mobileNumber);
    if (user?.mobileNumber) return { mobile: user.mobileNumber, staffName: String(user.name).trim() };
    return { mobile: process.env.SMART_METER_WHATSAPP_MOBILE || "", staffName: "Team" };
  } catch {
    return { mobile: process.env.SMART_METER_WHATSAPP_MOBILE || "", staffName: "Team" };
  }
}

export async function notifyAfterSubmit({ step, hold, data, row }) {
  const sent = row.steps?.[step]?.submittedAt ?? "";
  const stage = row.stage;
  const arrived = (page) => stage === page && step !== page; // the case has just come to this page
  const jobs = [];
  const go = (event, options) => jobs.push(notify(event, row, options));

  if (step === "documentReceive" && !hold) go("doc_received");

  if (step === "nameCheck") {
    if (!hold) go("doc_verified");
    // A document correction goes back to Document Receive; Name Correction / Owner Change are announced when that page opens.
    else if (stage === "documentReceive") go("doc_correction", { ctx: { detail: correctionDetail(row) }, key: sent });
  }

  if (step === "login") {
    if (!hold) go("login_done");
    else if (data.holdCode === "H03") go("login_pending", { key: sent });
    else if (data.holdCode === "H02") go("other_vendor", { key: sent });
  }

  if (arrived("nameCorrection")) go("name_correction", { ctx: { detail: correctionDetail(row) }, key: sent });
  if (arrived("ownerChange")) go("owner_change", { ctx: { detail: correctionDetail(row) }, key: sent });
  if ((step === "nameCorrection" || step === "ownerChange") && !hold) go("bill_corrected");
  if (arrived("agreementUpload")) go("agreement_sign");

  if (step === "siteSurvey" && !hold) go("survey_done");
  // No smart meter at a Chhattisgarh site: Satyam is told to get one installed (once per case).
  if (step === "siteSurvey" && !hold && data.smartMeterPresent === "No" && row.state === "Chhattisgarh") {
    const { mobile, staffName } = await smartMeterContact();
    go("smart_meter_needed", { mobile, ctx: { staffName } });
  }

  if (step === "janSamarth" && !hold) go("jansamarth_approved");
  if (step === "bankFileReady" && !hold) go("bank_file_ready", { ctx: { bank: data.bank, branch: data.bankBranch } });
  if (step === "fileSubmission" && !hold) {
    const bank = row.steps?.bankFileReady;
    go("file_submitted", { ctx: { bank: bank?.bank, branch: bank?.bankBranch } });
  }
  if (step === "loanIssue") {
    if (data.loanDecision === "Sanctioned") go("loan_approved");
    else if (data.loanDecision === "Rejected") go("loan_issue", { key: sent });
  }
  if (step === "firstInstallment" && !hold) go("bank_first_installment", { ctx: { amount: data.amount } });
  // Down payment is asked only when the Bank 70% step said it is needed and something is left to pay.
  if (arrived("receiveDp")) {
    const due = num(row.dealAmount) - num(row.steps?.firstInstallment?.amount);
    if (row.steps?.firstInstallment?.downPaymentRequired === "Yes" && due > 0) go("down_payment_due", { ctx: { amount: due } });
  }
  if (step === "receiveDp" && !hold) go("down_payment_received", { ctx: { amount: data.amount } });

  if (arrived("cashAskPayment")) go("cash_90_due", { ctx: { amount: ninetyPercent(row) } });
  if (step === "cashPaymentReceived" && data.paymentReceived === "Yes") go("cash_received", { ctx: { amount: ninetyPercent(row) } });
  if (arrived("subsidyChequeReady")) {
    const subsidy = num(row.quotationCentralSubsidy) + num(row.quotationStateSubsidy);
    go("subsidy_cheque_docs", { ctx: { amount: Math.max(0, num(row.dealAmount) - subsidy) } });
  }

  // Plant Commissioning: the inverter ID and password go to the customer.
  if (step === "generationWifi" && !hold) {
    go("inverter_details", { ctx: { company: data.inverterCompany, inverterId: data.inverterId, password: data.inverterPassword } });
  }

  if (step === "dispatch" && !hold) go("material_dispatched", { ctx: { dispatchDate: data.dispatchDate } });

  await Promise.all(jobs);
}

// Survey List: a surveyor was assigned by hand (not the page's default assignee). The customer gets the surveyor's name, the
// surveyor gets the customer's details. `surveyors` = the chosen users.
export async function notifySurveyAssigned(row, surveyors) {
  const list = (surveyors ?? []).filter(Boolean);
  if (!list.length) return;
  const first = list[0];
  await Promise.all([
    notify("survey_due", { ...row }, { ctx: { surveyorName: first.name, surveyorMobile: first.mobileNumber }, key: first.id }),
    ...list.map((u) => notify("survey_assigned_surveyor", row, { mobile: u.mobileNumber, ctx: { surveyorName: u.name }, key: u.id })),
  ]);
}
