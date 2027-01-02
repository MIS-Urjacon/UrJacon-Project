"use client";
import { Paperclip, FileImage, FileText } from "lucide-react";
import { Pill, RoutePill } from "@/components/ui";
import { NAME_DOCS, docData } from "@/lib/workflow";
import { PROCESS_CONFIG } from "@/lib/processConfig";
import { PAYMENT_PRICE_STEPS, PRICE_STEPS } from "@/lib/caseDetails";

// Reusable table columns for the step pages.
//  - A step's own submitted data is shown in its History tab (OUT below).
//  - Important data from earlier steps is carried into the next pages (both tabs)
//    so the person submitting the next step can see it without opening anything.
//  - Every value has its own column (no two values stacked in one cell). A group of
//    related columns is written as an array; OUT / CARRY are flattened at the end.
// Column shape: { label, cell(row), mono?: IDs in mono, num?: right-aligned figures }.

export const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const day = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
const step = (r, key) => r.steps?.[key];
const dash = <span className="text-slate-300">—</span>;
const fmtDate = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? day(v.slice(0, 10)) : v);
const yn = (v) => (v === true ? "Yes" : v === false ? "No" : v);
const has = (v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);

// Kept for older imports: two values on two lines. New columns do not use it.
export function Stack({ top, bottom }) {
  return (
    <div className="leading-tight">
      <div className="text-slate-700">{top || "-"}</div>
      <div className="text-xs text-slate-400">{bottom || "-"}</div>
    </div>
  );
}

// Long text wraps to two lines (narrow column), the full text is on hover.
function Clip({ text, className = "" }) {
  return (
    <span className={`w-max max-w-52 whitespace-normal [overflow-wrap:anywhere] line-clamp-2 ${className}`} title={text}>
      {text}
    </span>
  );
}

// File links on lists load the original only when opened.
function FileLinks({ files, size = "sm" }) {
  const list = Array.isArray(files) ? files.filter((f) => f?.url) : [];
  if (list.length === 0) return dash;
  const box = size === "lg" ? "h-8 w-8" : "h-7 w-7";
  return (
    <span className="inline-flex gap-1 align-middle">
      {list.map((f) => (
        <a
          key={f.url}
          href={f.url}
          target="_blank"
          rel="noreferrer"
          title={f.name || "Open file"}
          aria-label={f.name ? `Open ${f.name}` : "Open file"}
          className={`flex ${box} items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 transition-colors hover:border-brand`}
        >
          {f.url.endsWith(".pdf") ? (
            <FileText size={14} className="text-slate-400" />
          ) : (
            <FileImage size={14} className="text-slate-400" />
          )}
        </a>
      ))}
    </span>
  );
}

// ---- Column builders ----
const col = (label, cell, opts = {}) => ({ label, cell, ...opts });
const textCol = (label, get, opts) =>
  col(label, (r) => {
    const v = get(r);
    return has(v) ? <Clip text={String(v)} /> : dash;
  }, opts);
const moneyCol = (label, get) =>
  col(label, (r) => {
    const v = get(r);
    return has(v) ? money(v) : dash;
  }, { num: true });
const dateCol = (label, get) =>
  col(label, (r) => {
    const v = get(r);
    return has(v) ? <span className="tabular-nums">{fmtDate(v)}</span> : dash;
  });
const filesCol = (label, get, size) => col(label, (r) => <FileLinks files={get(r)} size={size} />);

// One column per field of one step. items = [[label, key, kind?]]; kind: money | date | yn | files | list
function fieldCols(stepKey, items) {
  return items.map(([label, key, kind]) => {
    const get = (r) => step(r, stepKey)?.[key];
    if (kind === "money") return moneyCol(label, get);
    if (kind === "date") return dateCol(label, get);
    if (kind === "files") return filesCol(label, get);
    if (kind === "yn") return textCol(label, (r) => yn(get(r)));
    if (kind === "list") return textCol(label, (r) => (Array.isArray(get(r)) ? get(r).join(", ") : get(r)));
    return textCol(label, get);
  });
}

const remarkCol = (key, label = "Remark") => textCol(label, (r) => step(r, key)?.remark);

// Where a case's document check lives: Document Verification's step data, else (older cases) the received-documents data.
const lastCorrection = (r) => r?.correctionHistory?.at(-1);
const verifyData = (r) => (r?.steps?.nameCheck?.verificationResult ? r.steps.nameCheck : docData(r));

const SHORT = { aadhaar: "Aadhaar", pan: "PAN", passbook: "Passbook", bill: "Bijli Bill" };

// Name written on each document: red when it does not match, clip opens the file.
const nameCols = NAME_DOCS.map(([k]) =>
  col(`Name on ${SHORT[k]}`, (r) => {
    const doc = docData(r)?.[k];
    if (!doc?.name) return dash;
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className={doc.matched ? "text-slate-700" : "font-medium text-rose-600"}>{doc.name}</span>
        {doc.files?.[0] && (
          <a href={doc.files[0].url} target="_blank" rel="noreferrer" title={doc.files[0].name} className="text-slate-400 transition-colors hover:text-brand-dark">
            <Paperclip size={14} />
          </a>
        )}
      </span>
    );
  })
);

// Bank details live on Bank File Ready; cases from before the change kept them on File Submission in Bank.
const bankStep = (r) => (r.steps?.bankFileReady?.bank ? r.steps.bankFileReady : r.steps?.fileSubmission);
const bankGet = (key) => (r) => (bankStep(r)?.bank ? bankStep(r)[key] : undefined);

// The case's own fields, one column each, for the pages' base columns.
export const BASE = {
  bp: textCol("BP SC Number", (r) => r.bpScNumber, { mono: true }),
  village: textCol("Village", (r) => r.village),
  state: textCol("State", (r) => r.state),
  branch: textCol("Branch", (r) => r.branch),
  productCode: textCol("Product Code", (r) => r.productCode, { mono: true }),
  dealAmount: moneyCol("Deal Amount", (r) => r.dealAmount),
  quotationRef: textCol("Quotation Ref.", (r) => r.quotationReference, { mono: true }),
  preferredMode: col("Preferred Payment", (r) => (r.preferredPaymentMode ? <RoutePill route={r.preferredPaymentMode} /> : dash)),
  dealer: textCol("Dealer", (r) => r.dealer),
  liaisoning: textCol("Liaisoning", (r) => r.liaisoning),
  route: textCol("Route", (r) => r.route),
};

const loginCheckCol = col("Login Check", (r) => (step(r, "login")?.loginCheck ? <Pill color="green">{step(r, "login").loginCheck}</Pill> : dash));
const loginRemarkCol = textCol("Login Remark", (r) => step(r, "login")?.remark);
const loginImagesCol = filesCol("Login Images", (r) => step(r, "login")?.images);
const loginAckCol = filesCol("Acknowledgement", (r) => step(r, "login")?.acknowledgementFiles);
const dealAmountCol = moneyCol("Deal Amount", (r) => r.dealAmount);

export const C = {
  // From the case itself (entered when the case was added)
  routeAmount: [textCol("Route", (r) => r.route), dealAmountCol],
  dealerLiaison: [textCol("Dealer", (r) => r.dealer), textCol("Liaisoning", (r) => r.liaisoning)],
  // Login PMSG
  loginResult: loginCheckCol,
  loginRemark: [loginRemarkCol, loginImagesCol],
  // PMSG Application No. entered at Login (Login History)
  pmsgNumber: textCol("PMSG Application No.", (r) => step(r, "login")?.applicationNo, { mono: true }),
  loginDetail: [loginCheckCol, loginRemarkCol, loginImagesCol, loginAckCol],
  // Document Receive
  received: [
    dateCol("Received Date", (r) => step(r, "documentReceive")?.receivedDate),
    textCol("Received Through", (r) => (step(r, "documentReceive")?.receivedDate ? step(r, "documentReceive").receivedThrough : undefined)),
  ],
  verified: [
    col("Verification", (r) => {
      const v = step(r, "nameCheck");
      if (!v) return dash;
      const label = v.verificationStatus ?? v.verificationResult ?? "Verified";
      return <Pill color={label === "Pending" ? "amber" : "green"}>{label}</Pill>;
    }),
    textCol("Verification Remark", (r) => step(r, "nameCheck")?.remark),
  ],
  // Name Check
  names: nameCols,
  // The document check is done at Document Verification (nameCheck); an older case kept it with the received documents.
  verification: [
    col("Document Result", (r) => {
      const v = verifyData(r);
      return v?.verificationResult ? <Pill color={v.verificationResult === "Verified" ? "green" : "amber"}>{v.verificationResult}</Pill> : dash;
    }),
    textCol("Tata / Non-Tata", (r) => docData(r)?.systemType),
    textCol("Correction Documents", (r) => lastCorrection(r)?.documents?.join(", ") ?? verifyData(r)?.correctionDocuments?.join(", "), { tone: "amber" }),
    textCol("Correction Type", (r) => lastCorrection(r)?.type ?? verifyData(r)?.correctionType, { tone: "amber" }),
    textCol("Correction Reason", (r) => lastCorrection(r)?.reason ?? verifyData(r)?.correctionReason, { tone: "amber" }),
  ],
  // The same without Tata / Non-Tata: Document Verification's own History.
  verificationOnly: [
    col("Document Result", (r) => {
      const v = verifyData(r);
      return v?.verificationResult ? <Pill color={v.verificationResult === "Verified" ? "green" : "amber"}>{v.verificationResult}</Pill> : dash;
    }),
    textCol("Correction Documents", (r) => lastCorrection(r)?.documents?.join(", ") ?? verifyData(r)?.correctionDocuments?.join(", "), { tone: "amber" }),
    textCol("Correction Type", (r) => lastCorrection(r)?.type ?? verifyData(r)?.correctionType, { tone: "amber" }),
    textCol("Correction Reason", (r) => lastCorrection(r)?.reason ?? verifyData(r)?.correctionReason, { tone: "amber" }),
  ],
  // The last correction found at Document Verification, carried to the pages after it (Name Correction, Owner Change, Login, Agreement).
  correction: [
    textCol("Correction Type", (r) => lastCorrection(r)?.type, { tone: "amber" }),
    textCol("Correction Reason", (r) => lastCorrection(r)?.reason, { tone: "amber" }),
  ],
  tata: textCol("Tata / Non-Tata", (r) => docData(r)?.systemType),
  // Site Survey
  contact: [
    textCol("Contact Number", (r) => step(r, "siteSurvey")?.contactNumber, { mono: true }),
    textCol("Surveyor", (r) => step(r, "siteSurvey")?.surveyorName),
  ],
  surveyDate: dateCol("Survey Date", (r) => step(r, "siteSurvey")?.surveyDate),
  surveyDispatch: [
    textCol("Survey Village", (r) => (step(r, "siteSurvey") ? step(r, "siteSurvey").village || r.village : undefined)),
    textCol("Survey Contact", (r) => step(r, "siteSurvey")?.contactNumber, { mono: true }),
    textCol("Surveyor", (r) => step(r, "siteSurvey")?.surveyorName),
    dateCol("Survey Date", (r) => step(r, "siteSurvey")?.surveyDate),
  ],
  // Payment Work Start
  cashLoan: [
    col("Cash or Loan", (r) => (step(r, "paymentWorkStart")?.cashOrLoan ? <RoutePill route={step(r, "paymentWorkStart").cashOrLoan} /> : dash)),
    textCol("Corridor", (r) => step(r, "paymentWorkStart")?.corridor),
  ],
  // Loan steps (the bank details are filled at Bank File Ready; older cases kept them on File Submission)
  bankInfo: [textCol("Bank", bankGet("bank")), textCol("Bank Branch", bankGet("bankBranch"))],
  bankNameBranch: [textCol("Bank Name", bankGet("bank")), textCol("Branch Name", bankGet("bankBranch"))],
  quotationAmount: moneyCol("Quotation Amount", bankGet("bankQuotation")),
  bankRouteOffice: [
    textCol("Bank Route", (r) => step(r, "bankFileReady")?.bankRoute),
    textCol("Bank Office", (r) => step(r, "bankFileReady")?.bankOffice),
  ],
  quotation: [moneyCol("Bank Quotation", bankGet("bankQuotation")), textCol("Responsible Person", bankGet("responsiblePerson"))],
  firstAmount: moneyCol("Bank 70% Received", (r) => step(r, "firstInstallment")?.amount),
  dpAmount: moneyCol("Down Payment Received", (r) => step(r, "receiveDp")?.amount),
  remark: remarkCol,
  // Cash flow
  dealNinety: [dealAmountCol, moneyCol("90% Amount", (r) => Math.round((Number(r.dealAmount) || 0) * 0.9))],
  payRecv: col("90% Received", (r) => {
    const p = step(r, "cashPaymentReceived");
    return p ? <Pill color={p.paymentReceived === "Yes" ? "green" : "red"}>{p.paymentReceived}</Pill> : dash;
  }),
  approver: textCol("Approver", (r) => step(r, "cashApproval")?.approver),
  paymentSent: [
    dateCol("Details Sent On", (r) => r.paymentDetailsSent?.at(-1)?.at?.slice(0, 10)),
    textCol("Sent By", (r) => r.paymentDetailsSent?.at(-1)?.by),
    col("Times Sent", (r) => (r.paymentDetailsSent?.length ? r.paymentDetailsSent.length : dash), { num: true }),
  ],
  meterImage: filesCol("Meter Image", (r) => step(r, "meterInspection")?.meterImages, "lg"),
  approvalImage: filesCol("Approval Image", (r) => step(r, "cashApproval")?.images, "lg"),
  // Installation flow
  installer: textCol("Installer Name", (r) => step(r, "assignInstaller")?.installerName),
  warrantyBalance: [
    col("Balance Status", (r) => (step(r, "warranty")?.balanceStatus ? <Pill color={step(r, "warranty").balanceStatus === "Cleared" ? "green" : "red"}>{step(r, "warranty").balanceStatus}</Pill> : dash)),
    moneyCol("Balance Due", (r) => step(r, "warranty")?.balanceDue),
    moneyCol("Balance Recovered", (r) => step(r, "warranty")?.balanceRecovered),
  ],
  warrantyDetail: [
    textCol("Warranty Type", (r) => step(r, "warranty")?.warrantyType),
    textCol("Tata Warranty Ref.", (r) => (step(r, "warranty")?.warrantyType === "Tata" ? step(r, "warranty").tataWarrantyReference : undefined), { mono: true }),
    textCol("Panel Warranty (DCR)", (r) => (step(r, "warranty")?.warrantyType && step(r, "warranty").warrantyType !== "Tata" ? step(r, "warranty").panelWarrantyDcr : undefined)),
    textCol("Inverter Registration", (r) => (step(r, "warranty")?.warrantyType && step(r, "warranty").warrantyType !== "Tata" ? step(r, "warranty").inverterRegistration : undefined)),
  ],
  warrantyHandover: [
    dateCol("Warranty Date", (r) => step(r, "warranty")?.warrantyDate),
    textCol("Handover Kit", (r) => (step(r, "warranty")?.warrantyDate ? step(r, "warranty").handoverKitGiven : undefined)),
  ],
};

// Each step's own submitted data (History tab).
export const OUT = {
  documentReceive: [C.received, C.tata, C.names],
  login: [C.pmsgNumber, C.loginDetail],
  nameCheck: [C.verified, C.verificationOnly],
  siteSurvey: [C.contact, C.surveyDate],
  paymentWorkStart: [C.cashLoan],
  bankFileReady: [C.bankNameBranch, C.quotationAmount, C.bankRouteOffice, remarkCol("bankFileReady")],
  loanIssue: [remarkCol("loanIssue")],
  fileSubmission: [remarkCol("fileSubmission")],
  firstInstallment: [
    C.firstAmount,
    textCol("Down Payment Required", (r) => step(r, "firstInstallment")?.downPaymentRequired),
    remarkCol("firstInstallment"),
  ],
  receiveDp: [C.dpAmount, remarkCol("receiveDp")],
  dispatch: [remarkCol("dispatch")],
  cashAskPayment: [C.paymentSent, dateCol("Customer Payment Date", (r) => step(r, "cashAskPayment")?.paymentDate), remarkCol("cashAskPayment")],
  cashPaymentReceived: [C.payRecv, remarkCol("cashPaymentReceived")],
  cashApproval: [C.approver, C.approvalImage, remarkCol("cashApproval")],
  cashDispatch: [remarkCol("cashDispatch")],
  assignInstaller: [C.installer, remarkCol("assignInstaller", "Working Remarks")],
  inspectionFile: [remarkCol("inspectionFile")],
  meterInspection: [C.meterImage, remarkCol("meterInspection")],
  generationWifi: [remarkCol("generationWifi", "Working Remarks")],
  tariffCheck: [remarkCol("tariffCheck")],
  warranty: [C.warrantyBalance, C.warrantyDetail, C.warrantyHandover, remarkCol("warranty")],
};

// Important data from earlier steps, shown on the page of the step that needs it.
export const CARRY = {
  login: [C.verification, C.names],
  nameCheck: [C.received, C.verification, C.names],
  siteSurvey: [C.dealerLiaison],
  paymentWorkStart: [C.routeAmount, C.contact, C.surveyDate],
  bankFileReady: [C.cashLoan, C.routeAmount, C.contact],
  loanIssue: [C.cashLoan, C.routeAmount],
  fileSubmission: [C.cashLoan, C.routeAmount, C.bankNameBranch, C.quotation],
  firstInstallment: [C.bankInfo, C.quotation, C.routeAmount],
  receiveDp: [C.bankInfo, C.quotation, C.firstAmount],
  // One Dispatch page for Loan, Cash and Subsidy Cheque: the loan values and the cash values side by side (— where a case has none).
  dispatch: [C.surveyDispatch, C.quotation, C.firstAmount, C.dpAmount, C.dealNinety[1], C.payRecv, C.approver],
  cashAskPayment: [C.contact, C.dealNinety],
  cashPaymentReceived: [C.dealNinety, dateCol("Customer Payment Date", (r) => step(r, "cashAskPayment")?.paymentDate), remarkCol("cashAskPayment", "Ask Payment Remark")],
  cashApproval: [C.dealNinety, C.payRecv],
  cashDispatch: [C.surveyDispatch, C.dealNinety, C.payRecv, C.approver],
  assignInstaller: [C.contact, C.cashLoan],
  inspectionFile: [C.installer],
  meterInspection: [C.installer],
  generationWifi: [C.installer, C.contact],
  tariffCheck: [],
  warranty: [C.cashLoan, C.installer],
};

// ---------------------------------------------------------------------------
// Added columns: every submitted field is visible in History, and the data the next steps need is carried.
// ---------------------------------------------------------------------------

// Configured steps (lib/processConfig.js): one column per field, one per upload, then the remark.
// Labels with the rupee sign show as money.
function configColumns(stepKey) {
  const cfg = PROCESS_CONFIG[stepKey];
  const short = (l) => l.replace(/\s*\(.*?\)\s*/g, "").trim();
  const items = cfg.fields.map((f) => [
    short(f.label),
    f.key,
    f.type === "files" ? "files" : f.label.includes("₹") ? "money" : f.type === "date" ? "date" : undefined,
  ]);
  if (cfg.receiptStatus) items.unshift(["Receipt Status", "receiptStatus"]);
  return [...fieldCols(stepKey, items), remarkCol(stepKey)];
}

const docReviewCols = NAME_DOCS.map(([k]) =>
  col(`${SHORT[k]} Review`, (r) => {
    const n = verifyData(r);
    if (!n) return dash;
    const v = n.documentReviews?.[k] ?? n[k]?.reviewStatus;
    if (!v) return dash;
    return <span className={v === "Proper" ? "text-slate-700" : "font-medium text-rose-600"}>{v}</span>;
  })
);

const verifiedDocCols = NAME_DOCS.map(([k]) =>
  col(`${SHORT[k]} Verified`, (r) => {
    const v = step(r, "nameCheck");
    if (!v?.verified) return dash;
    return v.verified[k] ? <span className="text-slate-700">Verified</span> : <span className="font-medium text-rose-600">Not verified</span>;
  })
);

const pricing = (r) => step(r, "documentReceive")?.pricing;
const docPricingCols = [
  col("System Size", (r) => {
    if (!step(r, "documentReceive")) return dash;
    const kw = pricing(r)?.kw ?? r.kwWanted;
    return has(kw) ? `${kw} kW` : dash;
  }, { num: true }),
  moneyCol("System Price", (r) => (step(r, "documentReceive") ? pricing(r)?.price ?? r.dealAmount : undefined)),
  moneyCol("Central Subsidy", (r) => pricing(r)?.centralSubsidy),
  moneyCol("State Subsidy", (r) => pricing(r)?.stateSubsidy),
  textCol("Grid Type", (r) => pricing(r)?.gridType),
  textCol("DCR / NDCR", (r) => pricing(r)?.dcrType),
  textCol("Panel Brand", (r) => pricing(r)?.panelBrand),
];

const C2 = {
  // Login PMSG hold / retry (Login History)
  loginHold: [
    textCol("Hold Reason", (r) => step(r, "login")?.holdReason, { tone: "red" }),
    dateCol("Retry Date", (r) => step(r, "login")?.retryDate),
  ],
  // Document Receive
  docReview: docReviewCols,
  paymentMode: col("Payment Mode", (r) => (step(r, "documentReceive")?.paymentMode ? <RoutePill route={step(r, "documentReceive").paymentMode} /> : dash)),
  docPricing: docPricingCols,
  systemType: textCol("Tata / Non-Tata", (r) => step(r, "documentReceive")?.systemType),
  terrace: filesCol("Terrace Geotag", (r) => step(r, "documentReceive")?.terracePhotoFiles),
  ownershipDoc: filesCol("Ownership Doc / Salary Slip", (r) => step(r, "documentReceive")?.ownershipFiles),
  // Document Verification: which documents were ticked
  verifiedDocs: verifiedDocCols,
  // Survey List
  surveyMeter: fieldCols("siteSurvey", [
    ["Smart Meter", "smartMeterPresent"],
    ["Material Needed", "materialNeeded"],
    ["Cement / Gitti / Balu", "materialsAvailable", "list"],
  ]),
  surveyElectrical: fieldCols("siteSurvey", [
    ["Phase Type", "phaseType"],
    ["Connection Category", "connectionCategory"],
    ["Meter Type", "meterType"],
  ]),
  surveyRoof: fieldCols("siteSurvey", [
    ["Roof Type", "roofType"],
    ["Mounting", "mountingType"],
    ["Structure Size", "structureSize"],
    ["Roof Facing", "roofOrientation"],
    ["Roof Condition", "roofCondition"],
    ["Roof Age (yrs)", "roofAge"],
    ["Usable Area (sqft)", "usableArea"],
    ["Shading", "shading"],
    ["Roof Access", "accessDetails"],
  ]),
  surveyCables: fieldCols("siteSurvey", [
    ["Panel to Inverter (m)", "panelInverterDistance"],
    ["Inverter to DB (m)", "inverterDbDistance"],
    ["Earthing (m)", "earthingDistance"],
    ["Ventilation", "ventilation"],
    ["Wi-Fi / LAN", "wifiLan"],
  ]),
  surveyLogistics: fieldCols("siteSurvey", [
    ["Vehicle Access", "vehicleAccess"],
    ["Ladder Needed", "ladderNeeded"],
    ["Storage", "storageAvailable"],
    ["Obstacles", "obstacles"],
  ]),
  surveyRemarks: textCol("Surveyor Remarks", (r) => step(r, "siteSurvey")?.surveyorRemarks),
  surveyMaterialCarry: textCol("Survey Material", (r) => step(r, "siteSurvey")?.materialNeeded),
  // Installation: Assign Installer date
  assignDate: dateCol("Installation Date", (r) => step(r, "assignInstaller")?.assignDate),
  meterGeotag: filesCol("Geotag Image", (r) => step(r, "meterInspection")?.meterGeotagFiles, "lg"),
  // Accounts Cash Receipt summary (carried into Dispatch)
  receiptCarry: [
    moneyCol("Cash Receipt Amount", (r) => step(r, "cashReceipt")?.amountReceived),
    textCol("Receipt Status", (r) => step(r, "cashReceipt")?.receiptStatus),
    textCol("Receipt No.", (r) => step(r, "cashReceipt")?.receiptNo, { mono: true }),
  ],
  // Balance Clearance (what the form saves)
  balanceClear: fieldCols("balanceClearance", [
    ["Total Amount", "totalAmount", "money"],
    ["Discount", "discount", "money"],
    ["Amount Received", "amountReceived", "money"],
    ["Remaining Balance", "remainingBalance", "money"],
    ["Cleared On", "clearanceDate", "date"],
  ]),
  // Small carry columns
  dispatchCarry: fieldCols("dispatch", [
    ["Dispatch Date", "dispatchDate", "date"],
    ["Dispatched By", "dispatchedBy"],
  ]),
  cashDispatchCarry: fieldCols("cashDispatch", [
    ["Cash Dispatch Date", "dispatchDate", "date"],
    ["Cash Dispatched By", "dispatchedBy"],
  ]),
  installDone: fieldCols("installationComplete", [
    ["Installed On", "installationDate", "date"],
    ["Installed By", "installerName"],
  ]),
  billCarry: fieldCols("billDcr", [
    ["Bill No.", "billNo"],
    ["DCR No.", "dcrNo"],
  ]),
  portalSubCarry: fieldCols("portalInstallation", [
    ["Portal Application", "applicationNo"],
    ["Portal Submitted On", "submissionDate", "date"],
  ]),
  inspectionCarry: fieldCols("inspectionFile", [
    ["Inspection Route", "inspectionRoute"],
    ["Inspection Filed On", "filedDate", "date"],
  ]),
  jeCarry: fieldCols("jeInspection", [
    ["JE Visit Date", "jeVisitDate", "date"],
    ["JE Approval", "jeApproval"],
  ]),
  leadSourceDate: [
    textCol("Lead Source", (r) => r.leadSource),
    dateCol("Lead Date", (r) => r.leadDate || r.timestamp),
  ],
  commissionCarry: fieldCols("generationWifi", [
    ["Inverter Company", "inverterCompany"],
    ["Inverter ID", "inverterId"],
    ["Wi-Fi Available", "wifiAvailable"],
    ["Installation Rating (kW)", "installationRating"],
  ]),
  portalApprovalCarry: fieldCols("portalInspectionApproval", [["Portal Approval Date", "portalApprovalDate", "date"]]),
  finalBankCarry: fieldCols("finalBankFile", [["Final 30% File Submitted", "submittedDate", "date"]]),
  finalBankPaid: fieldCols("finalBankPayment", [
    ["Final 30% Amount", "amount", "money"],
    ["Final 30% Received On", "receivedDate", "date"],
  ]),
  redeemCarry: fieldCols("subsidyRedeem", [
    ["Subsidy Reference", "subsidyReference"],
    ["Subsidy Redeemed On", "redeemDate", "date"],
  ]),
  disbursalCarry: fieldCols("subsidyDisbursal", [
    ["Central Disbursal", "centralDisbursalDate", "date"],
    ["State Disbursal", "stateDisbursalDate", "date"],
  ]),
  chequeCarry: fieldCols("subsidyChequeReady", [
    ["Central Cheque No.", "centralChequeNo"],
    ["State Cheque No.", "stateChequeNo"],
    ["Balance Received", "balanceReceived", "money"],
  ]),
  agreementCarry: fieldCols("agreementUpload", [
    ["Agreement Date", "agreementDate", "date"],
    ["Stamp Amount", "stampAmount", "money"],
  ]),
  janCarry: fieldCols("janSamarth", [["JanSamarth Approved", "approvalDate", "date"]]),
};

// ---- History (OUT): add what each step submitted but did not show yet. ----
const addOut = (key, ...cols) => {
  OUT[key] = [...(OUT[key] ?? []), ...cols];
};
addOut("documentReceive", C2.paymentMode, C2.docPricing, C2.terrace, C2.ownershipDoc, remarkCol("documentReceive"));
addOut("ownerChange", textCol("Old Owner Name", (r) => step(r, "ownerChange")?.previousOwnerName));
addOut("login", C2.loginHold);
addOut("nameCheck", C2.docReview, C2.verifiedDocs);
addOut("siteSurvey", C2.surveyMeter, C2.surveyElectrical, C2.surveyRoof, C2.surveyCables, C2.surveyLogistics, C2.surveyRemarks);
addOut("assignInstaller", C2.assignDate);

// Steps built from lib/processConfig.js: every configured field + remark (shown by ReferenceStepPage in History).
for (const key of Object.keys(PROCESS_CONFIG)) {
  if (key === "balanceClearance") OUT[key] = [C2.balanceClear, remarkCol(key)];
  else if (key === "meterInspection") OUT[key] = [C.meterImage, C2.meterGeotag, remarkCol(key)];
  else OUT[key] = configColumns(key);
}
addOut("installationComplete", ...fieldCols("installationComplete", [["Latitude", "latitude"], ["Longitude", "longitude"]]));

// ---- Carry (CARRY): earlier data the next step needs. ----
const addCarry = (key, ...cols) => {
  CARRY[key] = [...(CARRY[key] ?? []), ...cols];
};
addCarry("siteSurvey", loginRemarkCol, C2.paymentMode, C2.systemType, C2.docPricing);
addCarry("agreementUpload", C.pmsgNumber, C.routeAmount, C.correction);
addCarry("nameCorrection", C.pmsgNumber, C.correction);
addCarry("ownerChange", C.pmsgNumber, C.correction);
addCarry("janSamarth", C.cashLoan, C.routeAmount, C2.agreementCarry);
addCarry("bankFileReady", C2.janCarry);
addCarry("loanIssue", C.bankInfo, C.quotation);
addCarry("dispatch", dealAmountCol, C.cashLoan, C2.receiptCarry, C2.chequeCarry);
addCarry("cashDispatch", C2.receiptCarry, C2.surveyMaterialCarry);
addCarry("subsidyChequeReady", C.cashLoan, C.routeAmount, C2.agreementCarry);
addCarry("cashReceipt", C.cashLoan, C.routeAmount, C.payRecv, C2.chequeCarry);
addCarry("assignInstaller", C2.dispatchCarry);
addCarry("makeReference", C2.dispatchCarry, ...fieldCols("dispatch", [["TPWODL Reference", "tpwodlReference"]]));
addCarry("installationComplete", C.installer, C2.assignDate, C.contact, C2.dispatchCarry);
addCarry("billDcr", C2.installDone, C.cashLoan, C.payRecv);
addCarry("portalInstallation", C.pmsgNumber, C2.billCarry);
addCarry("inspectionFile", C2.portalSubCarry);
addCarry("meterInspection", C2.inspectionCarry, C2.leadSourceDate);
addCarry("jeInspection", C.meterImage);
addCarry("generationWifi", C2.jeCarry);
addCarry("portalInspectionApproval", C.pmsgNumber, C2.commissionCarry);
addCarry("tariffCheck", C.pmsgNumber, C2.portalApprovalCarry);
addCarry("finalBankFile", C.bankInfo, C.quotation, C2.portalApprovalCarry, C2.commissionCarry);
addCarry("finalBankPayment", C.bankInfo, C.quotation, C.firstAmount, C2.finalBankCarry);
addCarry("subsidyRedeem", C2.portalApprovalCarry);
addCarry("subsidyDisbursal", C2.redeemCarry);
addCarry("chequeDeposit", C2.disbursalCarry, C2.chequeCarry);
addCarry("balanceClearance", C.cashLoan, C.routeAmount, C.firstAmount, C.dpAmount, C2.finalBankPaid, C2.receiptCarry);
addCarry("warranty", C2.balanceClear, C2.commissionCarry);

// Groups were written as arrays: give every page a flat list of single-value columns,
// and drop a repeated label (the same value carried twice).
function flatUnique(list) {
  const seen = new Set();
  return list.flat(3).filter((c) => c && !seen.has(c.label) && seen.add(c.label));
}
for (const key of Object.keys(OUT)) OUT[key] = flatUnique(OUT[key]);
for (const key of Object.keys(CARRY)) CARRY[key] = flatUnique(CARRY[key]);
// Ensure the loan and cash pages carry the system price, including steps with no earlier pricing columns.
for (const key of Object.keys(CARRY)) {
  if (!PRICE_STEPS.includes(key)) CARRY[key] = CARRY[key].filter((c) => c.label !== "Deal Amount" && c.label !== "System Price");
  else if (PAYMENT_PRICE_STEPS.includes(key) && !CARRY[key].some((c) => c.label === "Deal Amount" || c.label === "System Price")) {
    CARRY[key].push(dealAmountCol);
  }
}
