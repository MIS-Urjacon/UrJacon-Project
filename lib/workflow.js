import { plannedDateFor } from "@/lib/tat";
// Shared (client + server) description of the case pipeline.
// A case sits in exactly one stage. Submitting a step moves it to the next stage.
// Order follows the design reference: verify documents (Name Check) first, then
// login on the portal, then the site survey.
export const FLOW = ["nameCheck", "login", "siteSurvey", "paymentWorkStart"];
// After Payment Work Start, a case chosen as "Loan" continues through these steps.
export const LOAN_FLOW = [
  "agreementUpload",
  "janSamarth",
  "bankFileReady",
  "fileSubmission",
  "loanIssue",
  "firstInstallment",
  "receiveDp",
  "cashReceipt",
  "dispatch",
];
// Legacy installation superset, also used by dashboard grouping and old-case fallbacks.
// New-case state/payment routing is defined by installPath() below.
export const INSTALL_FLOW = [
  "assignInstaller",
  "installationComplete",
  "billDcr",
  "portalInstallation",
  "inspectionFile",
  "meterInspection",
  "jeInspection",
  "generationWifi",
  "portalInspectionApproval",
];

// Legacy closure superset, also used by dashboard grouping. The live per-payment
// order is defined by closurePath() below.
export const CLOSURE_FLOW = [
  "finalBankFile",
  "finalBankPayment",
  "subsidyRedeem",
  "subsidyDisbursal",
  "chequeDeposit",
  "balanceClearance",
  "tariffCheck",
  "warranty",
  "handover",
];

// Login PMSG can send a case to one of these corrections; after it the case goes to the Agreement.
export const CORRECTION_STEPS = ["nameCorrection", "ownerChange"];

// Workflow version 3: Document Verification -> Login PMSG -> [Name Correction | Owner Change] -> Agreement -> Site Survey and Payment
// Work Start. The Name Correction / Owner Change is chosen at Document Verification (2026-12-09, `row.pendingCorrection`): the case goes
// to Login PMSG first (showing that choice as its status); after a successful login it goes to the chosen page, then to the Agreement. Cases made before it keep their old order (Agreement inside the Loan flow).
export const agreementFirst = (row) => Number(row?.workflowVersion) >= 3;

// Workflow version 4 (owner decision, 2026-12-31; set when Document Verification is submitted for a case that has not logged in):
// Document Verification -> [Name Correction | Owner Change] -> Login PMSG -> Make Agreement, and the Survey List opens only after
// Login Done (beside Make Agreement). Cases verified before keep the version 3 order.
export const loginAfterCorrection = (row) => Number(row?.workflowVersion) >= 4;

// The main steps of a case, before Payment Work Start's Cash / Loan branch.
function mainPath(row) {
  if (!agreementFirst(row)) return FLOW;
  const corrections = CORRECTION_STEPS.filter(
    (s) =>
      row?.steps?.[s] || row?.stage === s || row?.steps?.login?.route === s,
  );
  if (loginAfterCorrection(row)) return ["nameCheck", ...corrections, "login", "agreementUpload", "siteSurvey", "paymentWorkStart"];
  return [
    "nameCheck",
    "login",
    ...corrections,
    "agreementUpload",
    "siteSurvey",
    "paymentWorkStart",
  ];
}

// Existing installments without a recorded choice keep their original route.
export function loanDownPaymentChoice(row) {
  const installment = row?.steps?.firstInstallment;
  if (row?.steps?.paymentWorkStart?.cashOrLoan !== "Loan" || installment?.status !== "done") return "";
  return ["Yes", "No"].includes(installment.downPaymentRequired) ? installment.downPaymentRequired : "";
}

const loanFlow = (row) => {
  const choice = loanDownPaymentChoice(row);
  return LOAN_FLOW.filter((step) => {
    if (step === "agreementUpload") return !agreementFirst(row);
    if (step === "cashReceipt") return !choice;
    if (step === "receiveDp") return choice !== "No";
    return true;
  });
};

// Installation and inspection steps of THIS case (owner decision, 2026-12-14). After Installation Submission:
//  - Chhattisgarh: Meter Installation -> JE Site Inspection -> Plant Commissioning. A JE rejection sends the case back to
//    Inspection Pending (JE_REJECT_TARGET) and it walks Meter -> JE again, so Inspection Pending is on the path only then.
//  - Odisha: Inspection Pending -> (Soniya's "Move to Commissioning") -> Plant Commissioning; no Meter / JE.
// After Plant Commissioning: Loan goes straight to Final 30% (closure path); Cash / Subsidy Cheque go through Portal Inspection
// Approval. Tariff Check is no longer an installation step: every CG case reaches it after Balance Clearance; Odisha skips it.
export const JE_REJECT_TARGET = "inspectionFile";
export const isOdisha = (row) => row?.state === "Odisha";
export function installPath(row, mode = row?.steps?.paymentWorkStart?.cashOrLoan) {
  const head = ["assignInstaller", "installationComplete", "billDcr", "portalInstallation"];
  const inspection = isOdisha(row)
    ? ["inspectionFile"]
    : [
        ...(row?.stage === JE_REJECT_TARGET || row?.steps?.[JE_REJECT_TARGET] ? [JE_REJECT_TARGET] : []),
        "meterInspection",
        "jeInspection",
      ];
  return [
    ...head,
    ...inspection,
    "generationWifi",
    ...(mode === "Loan" ? [] : ["portalInspectionApproval"]),
  ];
}

const loanPath = (row) => [
  ...mainPath(row),
  ...loanFlow(row),
  ...installPath(row, "Loan"),
  ...closurePath(row, "Loan"),
];

// A case chosen as "Cash" runs these steps (from the Cash sheet):
//   Ask 90% payment -> 90% payment received?
//     Yes -> Dispatch
//     No  -> Credit Approval (Director approval) -> Dispatch
export const CASH_FLOW = [
  "cashAskPayment",
  "cashPaymentReceived",
  "cashApproval",
  "cashReceipt",
  "dispatch", // one Dispatch page for Loan, Cash and Subsidy Cheque (the old "cashDispatch" step was merged into it, 2026-12-10)
];
export const SUBSIDY_CHEQUE_FLOW = [
  "subsidyChequeReady",
  "cashReceipt",
  "dispatch",
];

// Steps that run beside the main path: the case is never "at" them (its stage does not change when they are
// submitted). Make Reference (Odisha only) opens after Dispatch and runs with Assign Installer (see referenceOpen).
export const PARALLEL_STEPS = ["makeReference"];

// A rejected deal (Issues & Problems > Reject Deal) leaves the pipeline: the case sits at this stage, listed under Lost Deals.
export const LOST_STAGE = "lostDeal";

// Every step a submit can target.
// Document Receive sits before Document Verification: a new case starts here, and once the
// documents are received it moves to Document Verification (FLOW is unchanged).
export const INTAKE_STEP = "documentReceive";

export const ALL_STEPS = [
  ...new Set([
    INTAKE_STEP,
    ...FLOW,
    "nameCorrection",
    "ownerChange",
    ...LOAN_FLOW,
    ...CASH_FLOW,
    ...SUBSIDY_CHEQUE_FLOW,
    ...INSTALL_FLOW,
    ...CLOSURE_FLOW,
    ...PARALLEL_STEPS,
  ]),
];

export const STAGE_LABEL = {
  documentReceive: "Document Receive",
  login: "Login PMSG",
  nameCheck: "Document Verification & Name Check",
  nameCorrection: "Name Correction",
  ownerChange: "Owner Change",
  siteSurvey: "Survey List",
  paymentWorkStart: "Payment Work Start",
  agreementUpload: "Make Agreement",
  janSamarth: "JanSamarth Application",
  bankFileReady: "Bank File Ready",
  loanIssue: "Loan Issue Cases Resolution",
  fileSubmission: "File Submission in Bank",
  firstInstallment: "Receive First Installment",
  receiveDp: "Receive DP",
  dispatch: "Dispatch",
  cashReceipt: "Accounts Cash Receipt",
  subsidyChequeReady: "Subsidy Cheque Documents",
  cashAskPayment: "Ask 90% Payment for Dispatch",
  cashPaymentReceived: "90% Payment Received?",
  cashApproval: "Credit Approval",
  cashDispatch: "Dispatch (Cash)",
  assignInstaller: "Assign Installer",
  makeReference: "Make Reference",
  installationComplete: "Installation Pending",
  billDcr: "Bill & DCR",
  portalInstallation: "Installation Submission",
  inspectionFile: "Inspection Pending",
  meterInspection: "Meter Installation",
  jeInspection: "JE Site Inspection",
  generationWifi: "Generation & Wifi",
  portalInspectionApproval: "Portal Inspection Approval",
  finalBankFile: "Final 30% Bank File",
  finalBankPayment: "Final 30% Received",
  subsidyRedeem: "Subsidy Redeem",
  subsidyDisbursal: "Subsidy Disbursal",
  chequeDeposit: "Subsidy Cheques Deposit",
  balanceClearance: "Balance Clearance",
  tariffCheck: "Tariff Check Required (CG Only)",
  warranty: "Warranty",
  handover: "Handover",
  lostDeal: "Lost Deals",
  done: "Completed",
};

export const STAGE_COLOR = {
  login: "blue",
  nameCheck: "amber",
  siteSurvey: "gray",
  paymentWorkStart: "blue",
  done: "green",
};

// Turnaround time (TAT) in days for each step.
// Planned Date = Timestamp + TAT. All 0 for now, so Planned Date equals Timestamp.
// Change a number here when a TAT is decided; new cases will use it.
export const TAT_DAYS = {
  documentReceive: 0,
  login: 0,
  nameCheck: 0,
  nameCorrection: 0,
  ownerChange: 0,
  siteSurvey: 0,
  paymentWorkStart: 0,
  agreementUpload: 0,
  janSamarth: 0,
  bankFileReady: 0,
  loanIssue: 0,
  fileSubmission: 0,
  firstInstallment: 0,
  receiveDp: 0,
  dispatch: 0,
  cashReceipt: 0,
  subsidyChequeReady: 0,
  // Cash sheet "When" values (40, 16, 24) look like hours, not days; not applied yet.
  cashAskPayment: 0,
  cashPaymentReceived: 0,
  cashApproval: 0,
  cashDispatch: 0,
  // Installation sheet "When" values (24, 14, 96, 24, 32) are working hours
  // (Config tab: 10:00-18:00, Sunday off). Not applied yet.
  assignInstaller: 0,
  makeReference: 0,
  installationComplete: 0,
  billDcr: 0,
  portalInstallation: 0,
  inspectionFile: 0,
  meterInspection: 0,
  jeInspection: 0,
  generationWifi: 0,
  portalInspectionApproval: 0,
  tariffCheck: 0,
  finalBankFile: 0,
  finalBankPayment: 0,
  subsidyRedeem: 0,
  subsidyDisbursal: 0,
  chequeDeposit: 0,
  balanceClearance: 0,
  warranty: 0,
  handover: 0,
};

export function addDays(iso, days) {
  return new Date(new Date(iso).getTime() + days * 86400000).toISOString();
}

// A step's TAT: the one saved in Settings > TAT (`tat` = { steps, workingHours }) or, without one, the
// TAT_DAYS number above in days.
export function tatFor(step, tat) {
  return tat?.steps?.[step] ?? { unit: "days", value: TAT_DAYS[step] ?? 0 };
}
export const hasTat = (step, tat) => Number(tatFor(step, tat).value) > 0;

// One schedule entry per step: when the case arrived, when it was planned to
// be done, and when it was actually done (null until submitted).
// `tat` is optional; routes that create a schedule pass the Settings > TAT config (readTatConfig).
export function newSchedule(step, timestamp, tat) {
  return {
    timestamp,
    plannedDate: plannedDateFor(
      timestamp,
      tatFor(step, tat),
      tat?.workingHours,
    ),
    actualDate: null,
  };
}

// The steps this case goes through, in order. After Payment Work Start the path
// depends on Cash or Loan (and, for Cash, on whether 90% payment was received).
export function stepPath(row) {
  const pw = row.steps?.paymentWorkStart;
  const main = mainPath(row);
  if (pw?.status === "done") {
    if (pw.cashOrLoan === "Loan") return loanPath(row);
    if (pw.cashOrLoan === "Cash") {
      const noPayment =
        row.steps?.cashPaymentReceived?.paymentReceived === "No";
      return [
        ...main,
        "cashAskPayment",
        "cashPaymentReceived",
        ...(noPayment ? ["cashApproval"] : []),
        "cashReceipt",
        "dispatch",
        ...installPath(row, "Cash"),
        ...closurePath(row, "Cash"),
      ];
    }
    if (pw.cashOrLoan === "Subsidy Cheque") {
      return [
        ...main,
        ...SUBSIDY_CHEQUE_FLOW,
        ...installPath(row, "Subsidy Cheque"),
        ...closurePath(row, "Subsidy Cheque"),
      ];
    }
  }
  return main;
}

function closurePath(row, mode = row?.steps?.paymentWorkStart?.cashOrLoan) {
  // A Chhattisgarh Loan case whose Plant Commissioning was done after 2026-12-15 runs Tariff Check beside Final 30% (tariffParallel),
  // so it is not a step of its own path any more. Every other Chhattisgarh case keeps Tariff Check in its path.
  const tariff = isOdisha(row) || tariffParallel(row) ? [] : ["tariffCheck"];
  if (mode === "Cash") {
    // Cash subsidy work starts only after the customer's balance is fully clear. CG then needs Tariff before redeem.
    return ["balanceClearance", ...tariff, "subsidyRedeem", "subsidyDisbursal", "warranty", "handover"];
  }
  if (mode === "Subsidy Cheque") {
    // Cheque cases are Odisha-only today, but the state rule remains explicit if that changes later.
    return ["subsidyRedeem", "subsidyDisbursal", "chequeDeposit", "balanceClearance", ...tariff, "warranty", "handover"];
  }
  return [
    ...(mode === "Loan" ? ["finalBankFile", "finalBankPayment"] : []),
    "subsidyRedeem",
    "subsidyDisbursal",
    "balanceClearance",
    ...tariff,
    "warranty",
    "handover",
  ];
}

// Tariff Check beside Final 30% (owner decision, 2026-12-15): when Plant Commissioning of a Chhattisgarh Loan case is submitted, the case
// is marked tariffParallel and Tariff Check opens at the same time as Final 30% Bank File. The case itself walks Final 30% -> ... step by
// step; Tariff Check can be done at any time (it blocks nothing except Warranty). Odisha Loan cases and Cash / Subsidy Cheque cases are unchanged.
export const tariffParallel = (row) => row?.tariffParallel === true;
export const tariffOpen = (row) =>
  tariffParallel(row) &&
  row?.state === "Chhattisgarh" &&
  row?.stage !== "tariffCheck" &&
  Boolean(row?.schedule?.tariffCheck?.timestamp) &&
  row?.steps?.tariffCheck?.status !== "done" &&
  row?.stage !== "done" &&
  row?.stage !== LOST_STAGE;

// Survey List opens after Login Done (version 4) so it runs beside Make Agreement and the rest of the flow. Cases verified before
// that (version 3 and older) keep it open from Document Verification. The survey is "open" until it is submitted; it must be done
// before Dispatch (see validate.js). A case that already logged in always counts.
export const surveyOpen = (row) =>
  (row?.steps?.login?.status === "done" || (!loginAfterCorrection(row) && row?.steps?.nameCheck?.status === "done")) &&
  row?.steps?.siteSurvey?.status !== "done" &&
  row?.stage !== "done" &&
  row?.stage !== LOST_STAGE;

// Make Reference (Odisha only, owner decision 2026-12-14): opens when Dispatch is submitted (that submit creates its schedule) and
// stays open until it is submitted. It runs in parallel with Assign Installer and does not block any later step. A case whose
// Dispatch was done before this page existed has no schedule for it, so it never opens (no flood of old cases).
export const referenceOpen = (row) =>
  row?.state === "Odisha" &&
  row?.steps?.dispatch?.status === "done" &&
  Boolean(row?.schedule?.makeReference?.timestamp) &&
  row?.steps?.makeReference?.status !== "done" &&
  row?.stage !== "done" &&
  row?.stage !== LOST_STAGE;

// Dispatch requires a completed report with the surveyor's remarks.
export const surveyReportDone = (row) => {
  const s = row?.steps?.siteSurvey;
  return (
    s?.status === "done" &&
    Boolean(String(s.surveyorRemarks ?? "").trim())
  );
};

// Stage a case moves to after `step` is submitted as done.
export function nextStage(step, row) {
  if (step === INTAKE_STEP) return FLOW[0];
  if (step === "paymentWorkStart") {
    const mode = row?.steps?.paymentWorkStart?.cashOrLoan;
    if (mode === "Loan") return loanFlow(row)[0];
    if (mode === "Subsidy Cheque") return SUBSIDY_CHEQUE_FLOW[0];
    return CASH_FLOW[0];
  }
  if (step === "login") {
    if (!agreementFirst(row)) return "paymentWorkStart"; // Site Survey is opened in parallel, not as the next stage
    // The correction chosen at Document Verification (kept as the login route when Login is submitted) comes right after Login.
    const route = row?.steps?.login?.route;
    return CORRECTION_STEPS.includes(route) ? route : "agreementUpload";
  }
  if (CORRECTION_STEPS.includes(step)) return loginAfterCorrection(row) && row?.steps?.login?.status !== "done" ? "login" : "agreementUpload";
  // After the agreement the case is on Site Survey and Payment Work Start (the survey runs in parallel).
  if (step === "agreementUpload" && agreementFirst(row))
    return "paymentWorkStart";
  if (step === "cashAskPayment") return "cashPaymentReceived";
  if (step === "cashPaymentReceived") {
    return row?.steps?.cashPaymentReceived?.paymentReceived === "Yes"
      ? "cashReceipt"
      : "cashApproval";
  }
  if (step === "cashApproval" || step === "subsidyChequeReady")
    return "cashReceipt";
  if (step === "cashReceipt") return "dispatch";
  if (step === "cashDispatch") return INSTALL_FLOW[0]; // old name of the merged Dispatch step
  // Inspection routing depends on the state (CG: Meter -> JE; Odisha: straight to Commissioning) and, after
  // Commissioning, on the payment mode (Loan goes straight to Final 30%).
  if (step === "portalInstallation") return isOdisha(row) ? "inspectionFile" : "meterInspection";
  if (step === "inspectionFile") return isOdisha(row) ? "generationWifi" : "meterInspection";
  if (step === "meterInspection") return "jeInspection";
  if (step === "jeInspection") return "generationWifi";
  if (step === "generationWifi") {
    return row?.steps?.paymentWorkStart?.cashOrLoan === "Loan" ? closurePath(row)[0] : "portalInspectionApproval";
  }
  if (step === "portalInspectionApproval") {
    const mode = row?.steps?.paymentWorkStart?.cashOrLoan;
    if (mode === "Loan") return "finalBankFile"; // compatibility for older loan cases that reached this page
    return closurePath(row, mode)[0];
  }
  const j = INSTALL_FLOW.indexOf(step);
  if (j >= 0) return INSTALL_FLOW[j + 1] ?? closurePath(row)[0];
  const close = closurePath(row);
  const c = close.indexOf(step);
  if (c >= 0) return close[c + 1] ?? "done";
  const loan = loanFlow(row);
  const i = loan.indexOf(step);
  if (i >= 0) return loan[i + 1] ?? INSTALL_FLOW[0];
  // Main steps: go to the next one not already done (older cases did Login first).
  for (let k = FLOW.indexOf(step) + 1; k < FLOW.length; k++) {
    if (row?.steps?.[FLOW[k]]?.status !== "done") return FLOW[k];
  }
  return FLOW[FLOW.length - 1];
}

// Label for "Sent to ..." text, where the next stage may depend on the case.
export function nextStageLabel(step) {
  if (step === "paymentWorkStart") return "Loan or Cash flow";
  if (step === "cashPaymentReceived") return "Dispatch or Credit Approval";
  return STAGE_LABEL[nextStage(step)];
}

export const billDcrVisit = (row) => row.schedule?.billDcr?.timestamp ?? row.timestamp;

export function pendingBillDcr(row) {
  const draft = row.billDcrDraft;
  return row.stage === "billDcr" && draft?.visit === billDcrVisit(row) ? draft : null;
}

// Compare names ignoring case, dots/punctuation and extra spaces.
export function normName(s) {
  return (s ?? "")
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9ऀ-ॿ\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// The documents / names / Tata-Non-Tata data of a case. New cases save it at Document Receive;
// older cases saved it at Document Verification.
export function docData(row) {
  const r = row?.steps?.documentReceive;
  return r?.aadhaar ? r : row?.steps?.nameCheck;
}

// Documents the customer hands over (checked at Document Receive).
export const RECEIVE_DOCS = [
  ["aadhaar", "Aadhaar Card"],
  ["pan", "PAN Card"],
  ["passbook", "Bank Passbook"],
  ["bill", "Electricity Bill"],
  ["cheque1", "Cheque 1"],
  ["cheque2", "Cheque 2"],
  ["paymentAgreement", "Payment Agreement"],
  ["terracePhoto", "Terrace Geotag Photo"],
];

export const NAME_DOCS = [
  ["aadhaar", "Aadhaar Card"],
  ["pan", "PAN Card"],
  ["passbook", "Bank Passbook"],
  ["bill", "Electricity Bill"],
];

// The documents asked at Document Receive (and verified at Document Verification) depend on the payment mode
// (owner decision, 2026-12-08): Cash = Aadhaar, Bank Passbook, Electricity Bill; Loan = those and the PAN Card;
// Subsidy Cheque = the Cash documents and Cheque 1, Cheque 2. With no mode chosen yet all four usual documents are asked.
// (The Terrace photo and the Ownership document are separate optional uploads in every mode.)
export const CHEQUE_DOCS = [
  ["cheque1", "Cheque 1"],
  ["cheque2", "Cheque 2"],
];
export function docsForMode(mode) {
  const keep =
    mode === "Cash"
      ? ["aadhaar", "passbook", "bill"]
      : mode === "Subsidy Cheque"
        ? ["aadhaar", "passbook", "bill", "cheque1", "cheque2"]
        : null;
  return keep
    ? [...NAME_DOCS, ...CHEQUE_DOCS].filter(([key]) => keep.includes(key))
    : [...NAME_DOCS];
}
