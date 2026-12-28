import { normName, NAME_DOCS, docsForMode, docData, loanDownPaymentChoice, surveyReportDone } from "@/lib/workflow";
import { EXTRA_FIELDS } from "@/lib/loanFields";
import { pricingFromInput } from "@/lib/proposal/lead";
import { SURVEY_CHOICES, SURVEY_MATERIALS, SURVEY_NUMBERS } from "@/lib/surveyFields";
import { HOLD_REASONS, PROCESS_CONFIG, RECEIPT_STATUS, receiptStatusRequired } from "@/lib/processConfig";
import { issueFilePattern as uploadFilePattern } from "@/lib/issues";

// Server-side validation of each step. Returns { error } or { data, hold }.
// hold = true means the submission is saved but the case stays at this step.

const str = (v, max = 300) => (v ?? "").toString().trim().slice(0, max);

function balanceClearance(data, row) {
  const totalAmount = Number(row.dealAmount || data.totalAmount || data.balanceDue || 0);
  const amountReceived = data.amountReceived === "" || data.amountReceived == null
    ? Number(data.balanceRecovered)
    : Number(data.amountReceived);
  if (!(totalAmount > 0)) return { error: "Quotation / deal amount is missing for this case" };
  if (!(amountReceived >= 0)) return { error: "Enter the total amount received till now" };
  // An optional discount lowers what the customer has to pay.
  const discount = data.discount === "" || data.discount == null ? 0 : Number(data.discount);
  if (!(discount >= 0)) return { error: "Enter a valid discount" };
  if (discount > totalAmount) return { error: "Discount cannot be more than the total amount" };
  const payable = totalAmount - discount;
  if (amountReceived > payable) return { error: "Received amount cannot be more than the amount to collect after the discount" };
  const remainingBalance = payable - amountReceived;
  const hold = remainingBalance > 0;
  const clearanceDate = str(data.clearanceDate, 10);
  if (!hold && (!/^\d{4}-\d{2}-\d{2}$/.test(clearanceDate) || isNaN(Date.parse(clearanceDate)))) {
    return { error: "Select a valid Balance Clearance Date" };
  }
  return {
    data: {
      workStatus: hold ? "Not Done" : "Done",
      totalAmount,
      discount,
      amountReceived,
      balanceDue: payable,
      balanceRecovered: amountReceived,
      remainingBalance,
      clearanceDate: hold ? "" : clearanceDate,
      holdCode: hold ? "H22" : "",
      holdReason: hold ? HOLD_REASONS.H22 : "",
      retryDate: "",
      remark: str(data.remark, 1000),
    },
    hold,
  };
}

function configuredStep(step, data, row) {
  if (step === "balanceClearance") return balanceClearance(data, row);
  const config = PROCESS_CONFIG[step];
  // Accounts Cash Receipt: the Receipt Status decides the result (see RECEIPT_STATUS).
  const receiptStatus = config.receiptStatus ? str(data.receiptStatus, 60) : "";
  if (config.receiptStatus && (receiptStatus || receiptStatusRequired(row)) && !Object.values(RECEIPT_STATUS).includes(receiptStatus)) return { error: "Select the Receipt Status" };
  const workStatus = config.receiptStatus ? (receiptStatus === RECEIPT_STATUS.BELOW ? "Not Done" : "Done") : config.noStatus ? "Done" : str(data.workStatus, 10);
  if (!["Done", "Not Done"].includes(workStatus)) return { error: "Select the Status" };
  const remark = str(data.remark, 1000);
  if (receiptStatus === RECEIPT_STATUS.WITHOUT && !remark) return { error: "Write the remark: who approved dispatch without cash or down payment, and when the payment is expected" };
  const hold = workStatus === "Not Done";
  const holdCode = config.receiptStatus ? (hold ? "H11" : "") : str(data.holdCode, 4);
  if (hold && !remark) return { error: "Remark is required while the step is on hold" };
  if (hold && config.holds?.length && !config.holds.includes(holdCode)) return { error: "Select the Hold Reason Code" };
  if (hold) return { data: { workStatus, holdCode, holdReason: HOLD_REASONS[holdCode] ?? "", retryDate: str(data.retryDate, 10), remark, ...(receiptStatus ? { receiptStatus } : {}) }, hold: true };

  const out = { workStatus, holdCode: "", holdReason: "", retryDate: "", remark, ...(receiptStatus ? { receiptStatus } : {}) };
  const loanCase = row?.steps?.paymentWorkStart?.cashOrLoan === "Loan";
  for (const item of config.fields) {
    if (item.notForLoan && loanCase) { out[item.key] = ""; continue; } // e.g. the TPWODL reference is not asked for Loan cases
    if (item.type === "files") {
      if (item.readOnlySource) {
        const existing = cleanFiles(row.steps?.[item.readOnlySource]?.[item.key], item.max ?? 5);
        out[item.key] = existing.length ? existing : cleanFiles(row.steps?.[step]?.[item.key], item.max ?? 5);
        continue;
      }
      const candidates = item.imageOnly && Array.isArray(data[item.key])
        ? data[item.key].filter((file) => /\.(jpg|png|webp|gif)$/i.test(file?.url ?? ""))
        : data[item.key];
      const files = cleanFiles(candidates, item.max ?? 5);
      if (item.required && files.length === 0) return { error: `Upload ${item.label}` };
      out[item.key] = files;
      continue;
    }
    if (item.type === "number") {
      const number = data[item.key] === "" || data[item.key] == null ? NaN : Number(data[item.key]);
      if (item.required && !(number >= 0)) return { error: `Enter ${item.label}` };
      out[item.key] = Number.isFinite(number) ? number : null;
      continue;
    }
    const value = str(data[item.key], item.maxLength ?? (item.type === "materials" ? 2000 : item.type === "text" ? 200 : 30));
    if (item.required && !value) return { error: `${item.type === "select" ? "Select" : "Enter"} ${item.label}` };
    if (item.options && value && !item.options.includes(value)) return { error: `Select a valid ${item.label}` };
    if (item.type === "date" && value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(Date.parse(value)))) return { error: `Select a valid ${item.label}` };
    out[item.key] = value;
  }

  if (step === "loanIssue") {
    if (out.loanDecision === "Sanctioned") {
      if (!(out.sanctionedAmount > 0)) return { error: "Enter the Sanctioned Amount" };
      out.rejectionReason = "";
    } else {
      if (!out.rejectionReason) return { error: "Enter the Rejection Reason" };
      out.sanctionedAmount = null;
      // A rejected loan does not move on: it stays in Pending on hold (H08) with the reason.
      return { data: { ...out, workStatus: "Not Done", holdCode: "H08", holdReason: out.rejectionReason, retryDate: "" }, hold: true };
    }
  }
  if (step === "agreementUpload") {
    const requiredStamp = row.state === "Odisha" ? 10 : 50;
    if (out.stampAmount !== requiredStamp) return { error: `Agreement stamp must be ₹${requiredStamp} for ${row.state || "Chhattisgarh"}` };
  }
  if (step === "subsidyChequeReady") {
    if (row.state !== "Odisha") return { error: "Subsidy Cheque flow is available only for Odisha cases" };
    if (out.balanceReceived < out.balanceAmount) return { error: "Full price-minus-subsidy balance must be received" };
    if (out.agreementConfirmed !== "Yes") return { error: "Signed subsidy agreement must be confirmed" };
  }
  if (["dispatch", "cashDispatch"].includes(step)) {
    if (!surveyReportDone(row)) return { error: "Complete the survey (Survey List) before dispatch" };
    const downPayment = loanCase ? loanDownPaymentChoice(row) : "";
    if (downPayment === "Yes" && row.steps?.receiveDp?.status !== "done") return { error: "Record the down payment before dispatch" };
    if (!downPayment && row.steps?.cashReceipt?.status !== "done") return { error: "Complete Accounts Cash Receipt before dispatch" };
    if (!loanCase && row.state === "Odisha" && !out.tpwodlReference) return { error: "Enter the TPWODL reference for Odisha dispatch" };
  }
  // Filed / submitted on: the day the step is submitted (not typed). The person is the signed-in user (submittedBy).
  if (step === "portalInstallation") {
    out.applicationNo = row.steps?.login?.applicationNo ?? "";
    out.submissionDate = todayIst();
  }
  if (step === "inspectionFile") out.filedDate = todayIst();
  if (step === "installationComplete") {
    for (const [key, limit] of [["latitude", 90], ["longitude", 180]]) {
      const raw = data[key];
      const coordinate = typeof raw === "number" || (typeof raw === "string" && raw.trim()) ? Number(raw) : NaN;
      if (!Number.isFinite(coordinate) || Math.abs(coordinate) > limit) return { error: "Capture a valid installation location" };
      out[key] = Number(coordinate.toFixed(7));
    }
  }
  if (step === "billDcr" && row.steps?.paymentWorkStart?.cashOrLoan === "Cash" && row.steps?.cashPaymentReceived?.paymentReceived !== "Yes") {
    return { error: "DCR is blocked until 90% payment is received" };
  }
  if (step === "jeInspection") {
    // The JE visit date is the day the step is submitted (not typed).
    out.jeVisitDate = todayIst();
    if (out.jeApproval === "Rejected") {
      if (!out.remark) return { error: "Write the remark: why the JE rejected the site inspection" };
      // Rejected: the case goes back to Inspection Pending with this remark (lib/jeRejection.js, called by the submit route).
      return { data: { ...out, workStatus: "Not Done", holdCode: "", holdReason: "JE rejected the site inspection", retryDate: "" }, hold: true };
    }
    if (out.jeApproval !== "Approved") return { error: "JE approval is required before commissioning" };
  }
  if (step === "portalInspectionApproval") {
    if (out.portalStatus === "Revert") {
      if (!out.remark) return { error: "Write the remark: why the portal reverted the inspection" };
      // Reverted: the case goes to Document Receive as an issue (see the submit route) and returns here once fixed.
      return { data: { ...out, portalApprovalDate: "", workStatus: "Not Done", holdCode: "", holdReason: "Portal reverted the inspection", retryDate: "" }, hold: true };
    }
    if (out.portalStatus !== "Approved") return { error: "Select the Status" };
    if (!out.portalApprovalDate) return { error: "Enter Portal Approval Date" };
  }
  if (
    step === "subsidyRedeem" &&
    row.steps?.paymentWorkStart?.cashOrLoan === "Cash" &&
    row.steps?.balanceClearance?.status !== "done"
  ) {
    return { error: "Clear the customer balance before redeeming the subsidy" };
  }
  if (step === "makeReference" && row.state !== "Odisha") return { error: "Make Reference is only for Odisha cases" };
  if (step === "chequeDeposit" && out.chequeStatus !== "Cleared") return { error: "Bounced subsidy cheques must be resolved before closure" };
  return { data: out, hold: false };
}

const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

function cleanFiles(list, max) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((f) => f && typeof f.url === "string" && uploadFilePattern.test(f.url))
    .slice(0, max)
    .map((f) => ({ url: f.url, name: str(f.name, 120) }));
}

// Shared validator for the loan steps: Status (Done / Not Done) + Remark,
// plus an amount for the "receive" steps and any extra fields (lib/loanFields.js). Not Done keeps the case at the step.
function simpleStep(withAmount, extra = [], remarkRequired = false) {
  return (data) => {
    // There is no Status field any more: submitting the popup completes the step.
    const workStatus = "Done";
    const remark = str(data.remark, 1000);
    const hold = false;
    if (remarkRequired && !remark) return { error: "Enter the remark" };
    const out = { workStatus, remark };
    if (withAmount) {
      const raw = data.amount;
      const amount = raw === "" || raw == null ? NaN : Number(raw);
      if (!hold && !(amount >= 0)) return { error: "Enter the amount received (Bank 70% / Down Payment)" };
      out.amount = Number.isFinite(amount) ? amount : null;
    }
    for (const f of extra) {
      const raw = data[f.key];
      if (f.type === "files") {
        out[f.key] = cleanFiles(raw, f.max ?? 3);
        if (f.required && out[f.key].length === 0) return { error: `Upload ${f.label}` };
        continue;
      }
      if (f.type === "date") {
        const v = str(raw, 10);
        if (!hold && !v) return { error: `Enter ${f.label}` };
        if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v)))) return { error: `Select a valid ${f.label}` };
        out[f.key] = v;
        continue;
      }
      if (f.type === "number") {
        const n = raw === "" || raw == null ? NaN : Number(raw);
        if (!hold && !(n >= 0)) return { error: `Enter ${f.label}` };
        out[f.key] = Number.isFinite(n) ? n : null;
      } else {
        const v = str(raw, 120);
        if (v && f.options && !f.master && !f.options.includes(v)) return { error: `Select a valid ${f.label}` };
        if (!hold && !v) return { error: `${f.type === "select" ? "Select" : "Enter"} ${f.label}` };
        out[f.key] = v;
      }
    }
    return { data: out, hold };
  };
}

const validators = {
  // ---- Installation flow ----
  assignInstaller: simpleStep(false, EXTRA_FIELDS.assignInstaller),
  inspectionFile: simpleStep(false),
  meterInspection: simpleStep(false),
  generationWifi: simpleStep(false),
  tariffCheck(data, row) {
    if (row?.state !== "Chhattisgarh") return { error: "Tariff Check Required is only for Chhattisgarh cases" };
    // Beside Final 30% (Loan, tariffParallel) it can be done at any time; on the older serial path it still follows Balance Clearance.
    if (!row?.tariffParallel && row?.steps?.balanceClearance?.status !== "done") return { error: "Complete Balance Clearance before Tariff Check Required" };
    return simpleStep(false)(data, row);
  },
  warranty(data, row) {
    if (row?.steps?.balanceClearance?.status !== "done") {
      return { error: "Complete Balance Clearance before warranty" };
    }
    if (row?.state === "Chhattisgarh" && row?.steps?.tariffCheck?.status !== "done") {
      return { error: "Complete Tariff Check Required before warranty" };
    }
    const remark = str(data.remark, 1000);

    const warrantyType = str(data.warrantyType, 20);
    if (!["Tata", "Non-Tata"].includes(warrantyType)) {
      return { error: "Select the Warranty Type" };
    }
    const warrantyDate = str(data.warrantyDate, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(warrantyDate) || isNaN(Date.parse(warrantyDate))) {
      return { error: "Select a valid Warranty Date" };
    }
    if (warrantyDate > new Date().toISOString().slice(0, 10)) {
      return { error: "Warranty Date cannot be in the future" };
    }
    const tataWarrantyReference = str(data.tataWarrantyReference, 120);
    const panelWarrantyDcr = str(data.panelWarrantyDcr, 10);
    const inverterRegistration = str(data.inverterRegistration, 10);
    if (warrantyType === "Tata" && !tataWarrantyReference) {
      return { error: "Enter the Tata Warranty Reference" };
    }
    if (warrantyType === "Non-Tata") {
      if (panelWarrantyDcr !== "Done") return { error: "Complete the panel warranty through DCR" };
      if (inverterRegistration !== "Done") return { error: "Complete the inverter online registration" };
    }

    // Warranty Documents are uploaded here; the Handover page shows them for download.
    const warrantyFiles = cleanFiles(data.warrantyFiles, 10);
    if (warrantyFiles.length === 0) return { error: "Upload the Warranty Documents" };

    return {
      data: {
        remark,
        warrantyFiles,
        warrantyType,
        tataWarrantyReference: warrantyType === "Tata" ? tataWarrantyReference : "",
        panelWarrantyDcr: warrantyType === "Non-Tata" ? panelWarrantyDcr : "",
        inverterRegistration: warrantyType === "Non-Tata" ? inverterRegistration : "",
        warrantyDate,
      },
      hold: false,
    };
  },
  // ---- Cash flow ----
  // Ask 90% Payment: the only status is "Send For Approval" (no Done / Not Done); the remark is optional.
  // The date the customer gave for the payment is optional; it goes to 90% Payment Received with the remark.
  cashAskPayment(data) {
    const paymentDate = str(data.paymentDate, 10);
    if (paymentDate && (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) || isNaN(Date.parse(paymentDate)))) {
      return { error: "Select a valid Customer Payment Date" };
    }
    return { data: { workStatus: "Send For Approval", remark: str(data.remark, 1000), ...(paymentDate ? { paymentDate } : {}) }, hold: false };
  },
  // Yes/No is an answer, not a hold: Yes goes to Dispatch, No goes to approval.
  cashPaymentReceived(data) {
    const paymentReceived = str(data.paymentReceived, 3);
    if (!["Yes", "No"].includes(paymentReceived)) return { error: "Select Yes or No" };
    return { data: { paymentReceived, remark: str(data.remark, 1000) }, hold: false };
  },
  cashApproval: simpleStep(false, EXTRA_FIELDS.cashApproval, true),
  cashDispatch: simpleStep(false),
  // ---- Loan flow ----
  bankFileReady: simpleStep(false, EXTRA_FIELDS.bankFileReady),
  loanIssue: simpleStep(false),
  fileSubmission: simpleStep(false, [], true),
  firstInstallment: simpleStep(true, EXTRA_FIELDS.firstInstallment),
  receiveDp: simpleStep(true),
  dispatch: simpleStep(false),

  login(data, row) {
    // Name Correction / Owner Change are decided at Document Verification (2026-12-09), no longer from Login PMSG.
    if (str(data.route, 20)) return { error: "Name Correction and Owner Change are decided at Document Verification" };
    const loginCheck = str(data.loginCheck, 30);
    if (!["Login Done", "Login Hold"].includes(loginCheck)) {
      return { error: "Select the Login Check in PMSG result" };
    }
    const remark = str(data.remark, 1000);
    const hold = loginCheck === "Login Hold";
    if (hold && !remark) return { error: "Remark is required when login is on hold" };
    const applicationNo = str(data.applicationNo, 120);
    const holdCode = str(data.holdCode, 4);
    const retryDate = str(data.retryDate, 10);
    if (!hold && !applicationNo) return { error: "Enter the PMSG Application No." };
    const acknowledgementFiles = hold ? [] : cleanFiles(data.acknowledgementFiles, 5);
    if (!hold && !acknowledgementFiles.length) return { error: "Upload the Acknowledgement image" };
    if (hold && !["H02", "H03"].includes(holdCode)) return { error: "Select the login Hold Reason" };
    return { data: { loginCheck, applicationNo: hold ? "" : applicationNo, holdCode: hold ? holdCode : "", holdReason: hold ? HOLD_REASONS[holdCode] : "", retryDate: hold ? retryDate : "", images: cleanFiles(data.images, 5), acknowledgementFiles, remark }, hold };
  },

  documentReceive(data, row) {
    // The BP SC Number is mandatory here (a lead may not have had it). The form sends it; the server saves it on the case
    // when it is new or changed. An older client that does not send it keeps the case's own number.
    const typedBp = str(data.bpScNumber ?? row.bpScNumber, 20).replace(/\s+/g, "");
    if (!/^\d{6,15}$/.test(typedBp)) return { error: "Enter the BP SC Number (digits only)" };
    const newBp = typedBp !== (row.bpScNumber ?? "") ? typedBp : "";
    // A new or changed number follows the state: Odisha 12 digits, Chhattisgarh 10 digits.
    const needDigits = { Odisha: 12, Chhattisgarh: 10 }[row.state];
    if (newBp && needDigits && newBp.length !== needDigits) return { error: `BP SC Number must be ${needDigits} digits for ${row.state}` };
    // The Terrace geotag photo is mandatory for Chhattisgarh and Odisha alike (owner decision, 2026-12-09).
    const terracePhoto = cleanFiles(data.terracePhotoFiles, 1);
    if (terracePhoto.length === 0) return { error: "Upload the Terrace geotag photo" };
    const out = {};
    // Document Receive only receives the documents (a file and the printed name each). The check (Proper / correction) is done at Document Verification.
    // The documents asked depend on the payment mode (Cash / Loan / Subsidy Cheque), see docsForMode.
    const receiveDocs = docsForMode(str(data.paymentMode, 20));
    for (const [key, label] of receiveDocs) {
      const name = str(data[key]?.name, 120);
      if (!name) return { error: `Enter the name on the ${label}` };
      const matched = normName(name) === normName(row.customerName);
      const submittedFiles = data[key]?.files;
      const files = cleanFiles(submittedFiles, key === "aadhaar" ? 2 : 1);
      if (key === "aadhaar") {
        // Aadhaar keeps the front first and the optional back second in the existing file list.
        if (!Array.isArray(submittedFiles) || !files.length || files[0].url !== submittedFiles[0]?.url) {
          return { error: "Upload the Aadhaar Card front side" };
        }
        if (files.length !== submittedFiles.length) return { error: "Upload a valid Aadhaar Card back side or leave it empty" };
      } else if (files.length === 0) return { error: `Upload the received ${label}` };
      out[key] = { name, matched, files };
    }
    const receivedThrough = str(data.receivedThrough, 30);
    if (!["WhatsApp", "Email", "Physical / Courier", "Field visit"].includes(receivedThrough)) {
      return { error: "Select how the documents were received" };
    }
    const receivedDate = str(data.receivedDate, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(receivedDate) || isNaN(Date.parse(receivedDate))) {
      return { error: "Select a valid Received Date" };
    }
    const systemType = str(data.systemType, 20);
    if (!["Tata", "Non-Tata"].includes(systemType)) return { error: "Select Tata or Non-Tata system type" };
    const pricing = pricingFromInput(data.pricing);
    if (!pricing) return { error: "Enter the system size (kW) and the system price" };
    const paymentMode = str(data.paymentMode, 20);
    if (paymentMode && !["Cash", "Loan", "Subsidy Cheque"].includes(paymentMode)) return { error: "Select a valid Payment Mode" };
    if (paymentMode === "Subsidy Cheque" && row.state !== "Odisha") return { error: "Subsidy Cheque mode is available only for Odisha cases" };
    // Subsidy Cheque: the Payment Agreement image (after Cheque 1 and 2) is required.
    const paymentAgreementFiles = paymentMode === "Subsidy Cheque" ? cleanFiles(data.paymentAgreementFiles, 1) : [];
    if (paymentMode === "Subsidy Cheque" && paymentAgreementFiles.length === 0) return { error: "Upload the Payment Agreement image" };
    // Additional Cash Receipt (optional): only with a Loan or Subsidy Cheque payment mode, never more than the system price.
    const additionalCash = ["Loan", "Subsidy Cheque"].includes(paymentMode) ? Math.round(Number(data.additionalCash) * 100) / 100 || 0 : 0;
    if (additionalCash < 0) return { error: "Enter a valid Additional Cash Receipt amount" };
    if (additionalCash > Number(pricing.price)) return { error: "The Additional Cash Receipt cannot be more than the system price" };
    return {
      data: {
        ...out,
        ...(newBp ? { bpScNumber: newBp } : {}),
        remark: str(data.remark, 1000),
        receivedThrough,
        receivedDate,
        systemType,
        paymentMode,
        ...(additionalCash > 0 ? { additionalCash } : {}),
        pricing,
        terracePhotoFiles: terracePhoto,
        ...(paymentAgreementFiles.length ? { paymentAgreementFiles } : {}),
        ownershipFiles: cleanFiles(data.ownershipFiles, 3), // Ownership Doc / Salary Slip (optional)
      },
      hold: false, // always goes on to Document Verification, which decides whether the documents are proper
    };
  },

  // Document Verification: the whole check of the documents received at Document Receive (owner decision, 2026-12-09). Each document is
  // marked Proper or Correction Required (a name that does not match the customer is a correction too). All proper: the case goes to
  // Login PMSG. Any correction: the correction type and reason are needed and the case goes back to Document Receive (see the submit route).
  nameCheck(data, row) {
    // Only the documents this case was asked for (by its payment mode at Document Receive) are verified.
    const src = docData(row) ?? {};
    const verifyDocs = docsForMode(src.paymentMode);
    const remark = str(data.remark, 1000);
    const reviews = {};
    const correctionDocuments = [];
    for (const [key, label] of verifyDocs) {
      const status = str(data.reviews?.[key], 30);
      if (!["Proper", "Correction Required"].includes(status)) return { error: `Mark the ${label} as proper or correction required` };
      const doc = src[key];
      const matched = doc?.name ? (doc.matched ?? normName(doc.name) === normName(row.customerName)) : true;
      const proper = status === "Proper" && matched;
      reviews[key] = proper ? "Proper" : "Correction Required";
      if (!proper) correctionDocuments.push(label);
    }
    const hold = correctionDocuments.length > 0;
    const correctionType = str(data.correctionType, 30);
    const correctionReason = str(data.correctionReason, 500);
    if (hold && !["Document Correction", "Name Correction", "Owner Change"].includes(correctionType)) return { error: "Select the required correction type" };
    if (hold && !correctionReason) return { error: "Enter the correction reason" };
    const holdCode = correctionType === "Owner Change" ? "H04" : "H05";
    // Older cases saved their document data here; keep it, only refresh the result.
    const legacy = row?.steps?.nameCheck?.aadhaar ? { ...row.steps.nameCheck } : {};
    return {
      data: {
        ...legacy,
        verified: Object.fromEntries(verifyDocs.map(([key]) => [key, reviews[key] === "Proper"])),
        documentReviews: reviews,
        verificationResult: hold ? "Correction Required" : "Verified",
        verificationStatus: hold ? "Correction Required" : "Verified",
        correctionDocuments,
        pendingDocuments: correctionDocuments,
        correctionType: hold ? correctionType : "",
        correctionReason: hold ? correctionReason : "",
        holdCode: hold ? holdCode : "",
        holdReason: hold ? HOLD_REASONS[holdCode] : "",
        remark,
      },
      hold,
    };
  },

  paymentWorkStart(data, row) {
    const cashOrLoan = str(data.cashOrLoan, 20);
    const workStatus = "Done"; // no Status field: submitting completes Payment Work Start
    const corridor = str(data.corridor, 10);
    if (!["Cash", "Loan", "Subsidy Cheque"].includes(cashOrLoan)) return { error: "Select a valid Payment Mode" };
    if (cashOrLoan === "Subsidy Cheque" && row.state !== "Odisha") return { error: "Subsidy Cheque mode is available only for Odisha cases" };
    if (!["Regular", "Special"].includes(corridor)) return { error: "Select the Corridor" };
    return { data: { cashOrLoan, workStatus, corridor }, hold: false };
  },

  siteSurvey(data, row) {
    // Customer, mobile and village come from the case; the survey date and the surveyor are set by the
    // server from the signed-in user when the survey is submitted (see /api/cases/[id]/submit).
    const customerName = str(row?.customerName, 120);
    const contactNumber = String(row?.mobile ?? "").replace(/\D/g, "").slice(-10);
    const village = str(row?.village || row?.address, 200);
    const surveyDate = str(data.surveyDate, 10);
    const surveyorName = str(data.surveyorName, 120);
    const surveyorUsername = str(data.surveyorUsername, 60);
    if (!surveyorName || !/^\d{4}-\d{2}-\d{2}$/.test(surveyDate)) return { error: "The survey date and surveyor could not be set. Please sign in again" };
    const smartMeterPresent = str(data.smartMeterPresent, 3);
    if (!["Yes", "No"].includes(smartMeterPresent)) return { error: "Select whether a smart meter is present" };
    const materialNeeded = str(data.materialNeeded, 1000);

    // The survey form's own questions (lib/surveyFields.js).
    const survey = {};
    for (const q of SURVEY_CHOICES) {
      const value = str(data[q.key], 60);
      if (!value) {
        if (q.required) return { error: `Select ${q.label}` };
        survey[q.key] = "";
        continue;
      }
      if (!q.options.includes(value)) return { error: `Select a valid ${q.label}` };
      survey[q.key] = value;
    }
    for (const q of SURVEY_NUMBERS) {
      const raw = data[q.key];
      const number = raw === "" || raw == null ? NaN : Number(raw);
      if (!Number.isFinite(number) || number < 0) {
        if (q.required) return { error: `Enter ${q.label}` };
        survey[q.key] = null;
        continue;
      }
      if (q.min && number < q.min) return { error: `${q.label} must be at least ${q.min}` };
      survey[q.key] = number;
    }
    survey.materialsAvailable = Array.isArray(data.materialsAvailable) ? SURVEY_MATERIALS.filter((m) => data.materialsAvailable.includes(m)) : [];
    survey.obstacles = str(data.obstacles, 500);
    survey.surveyorRemarks = str(data.surveyorRemarks, 1000);
    if (!survey.surveyorRemarks) return { error: "Enter the surveyor remarks" };
    // Optional PDF or picture of the survey (one file, uploaded through /api/upload/survey-pdf).
    survey.photoPdf = (Array.isArray(data.photoPdf) ? data.photoPdf : [])
      .filter((file) => /^\/api\/files\/Site-Survey\/[a-f0-9-]{36}\.(pdf|jpg|png|webp|gif)$/.test(file?.url))
      .slice(0, 1)
      .map((file) => ({ url: file.url, name: str(file.name, 160), type: file.url.endsWith(".pdf") ? "application/pdf" : "image" }));
    return {
      data: { customerName, contactNumber, village, surveyDate, surveyorName, surveyorUsername, smartMeterPresent, materialNeeded, ...survey },
      // Any meter: the survey is complete and Dispatch is open (owner decision, 2026-12-15). With "No" on a Chhattisgarh
      // case Satyam gets a WhatsApp message to get a smart meter installed (event smart_meter_needed).
      hold: false,
    };
  },
};

export function evaluate(step, data, row) {
  if (PROCESS_CONFIG[step]) return configuredStep(step, data ?? {}, row);
  return validators[step](data ?? {}, row);
}
