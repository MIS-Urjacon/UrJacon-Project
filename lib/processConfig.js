// Accounts Cash Receipt: one dropdown replaces Status + Hold Reason Code.
//   PAID    -> proper: the step is done, the case moves on to Dispatch
//   BELOW   -> hold (H11, cash below 90%): the case stays in Pending
//   WITHOUT -> moves on to Dispatch without cash or down payment (H21); the remark records who approved
// Accounts Cash Receipt: the Receipt Status is optional for Loan and Subsidy Cheque cases (owner decision, 2026-12-28). With none
// chosen the step is completed. Cash cases must still choose one.
export function receiptStatusRequired(row) {
  const mode = row?.steps?.paymentWorkStart?.cashOrLoan || row?.steps?.documentReceive?.paymentMode;
  return !["Loan", "Subsidy Cheque"].includes(mode);
}

export const RECEIPT_STATUS = {
  PAID: "90% Cash Received",
  BELOW: "Cash Below 90%",
  WITHOUT: "Dispatch Without Cash or Down Payment",
};

export const HOLD_REASONS = {
  H01: "Lead lost",
  H02: "Consumer already registered with another vendor",
  H03: "Call not connecting or OTP not shared",
  H04: "Owner change needed",
  H05: "Name spelling mismatch",
  H06: "No PAN card",
  H07: "Loan not possible in passbook bank / bank not listed",
  H08: "Loan rejected, curable",
  H09: "Loan rejected, final",
  H10: "Down payment pending",
  H11: "Cash case below 90%",
  H12: "Subsidy cheque, agreement or balance missing",
  H13: "DCR on hold, cash below 90%",
  H14: "No smart meter at site (CG)",
  H15: "TPWODL on hold (OD)",
  H16: "Reverification required",
  H17: "Duplicate serial number",
  H18: "Subsidy request returned",
  H19: "Subsidy cheque bounced (OD)",
  H20: "Customer complaint, any stage",
  H21: "Dispatch without cash or down payment",
  H22: "Balance pending at closure",
};

const field = (key, label, type = "text", extra = {}) => ({
  key,
  label,
  type,
  ...extra,
});

export const PROCESS_CONFIG = {
  loanIssue: {
    title: "PHS & Loan Decision",
    owner: "Bank / Reshmi",
    subtitle: "Record the bank loan decision.",
    holds: ["H08", "H09"],
    fields: [
      field("loanDecision", "Loan Decision", "select", {
        required: true,
        options: ["Sanctioned", "Rejected"],
      }),
      // Shown by the form only for the matching decision; the validator requires the one that applies.
      field("sanctionedAmount", "Sanctioned Amount (₹)", "number", {
        showWhen: { key: "loanDecision", value: "Sanctioned" },
      }),
      field("rejectionReason", "Rejection Reason", "text", {
        showWhen: { key: "loanDecision", value: "Rejected" },
      }),
    ],
  },
  nameCorrection: {
    title: "Name Correction",
    owner: "Soniya",
    subtitle:
      "Correct the name on the customer's document. When it is done the case goes to the Agreement.",
    holds: ["H05"],
    fields: [
      field("correctedName", "Corrected Name", "text", { required: true }),
      field("correctionFiles", "Corrected Document / Bill", "files", {
        max: 3,
      }),
    ],
  },
  ownerChange: {
    title: "Owner Change",
    owner: "Soniya",
    subtitle:
      "Change the owner on the connection / document. When it is done the case goes to the Agreement.",
    holds: ["H04"],
    fields: [
      field("newOwnerName", "New Owner Name", "text", { required: true }),
      field("ownerFiles", "Owner Change Document", "files", {
        max: 3,
      }),
    ],
  },
  agreementUpload: {
    title: "Make Agreement",
    noStatus: true, // no Status field: Complete Step finishes it
    owner: "Soniya",
    subtitle:
      "Upload the signed agreement; the case then goes to Site Survey and Payment Work Start. Stamp: ₹50 in Chhattisgarh, ₹10 in Odisha.",
    sheetLink: {
      label: "Agreement Maker",
      url: "https://docs.google.com/spreadsheets/d/1vQSomjJKmOOh8JIkFdF4IbtNWhbgiQheSsWKe1G8t5I/edit?gid=1913143869#gid=1913143869",
      hint: "Make the agreement in this sheet, then upload the signed agreement here.",
    },
    fields: [
      field("agreementDate", "Agreement Upload Date", "date", {
        required: true,
      }),
      field("stampAmount", "Stamp Amount (₹)", "number", {
        required: true,
        defaultByState: { Chhattisgarh: 50, Odisha: 10 },
        autoFrom: "case state",
      }),
      field("agreementFiles", "Signed Agreement", "files", {
        required: true,
        max: 2,
      }),
    ],
  },
  janSamarth: {
    title: "JanSamarth Application",
    owner: "Reshmi",
    subtitle: "Record the bank digital approval with its image.",
    holds: ["H07", "H08", "H09"],
    fields: [
      field("approvalDate", "Digital Approval Date", "date", {
        required: true,
      }),
      field("bankFileFiles", "Digital Approval", "files", { required: true, max: 5 }),
      field("bankOffice", "Office", "select", { master: "branch", maxLength: 80 }),
      field("quotationFiles", "Quotation Image", "files", {
        max: 1,
        sheetUrl: "https://docs.google.com/spreadsheets/d/1JKjshuqhKw-3xCFYGZAGOzcXnX9il3__YiJ5vLmLpao/edit?gid=1588897047#gid=1588897047",
      }),
    ],
  },
  subsidyChequeReady: {
    title: "Subsidy Cheque Documents",
    noStatus: true, // no Status field: Complete Step finishes it
    owner: "Chetan / Accounts",
    subtitle:
      "Odisha only: verify full balance, central and state cheques, and signed agreement before receipt.",
    holds: ["H12", "H19"],
    fields: [
      field("balanceAmount", "Price Minus Subsidy (₹)", "number", {
        required: true,
        defaultCalculation: "priceMinusSubsidy",
        autoFrom: "quotation price and subsidy",
      }),
      field("balanceReceived", "Balance Received (₹)", "number", {
        required: true,
      }),
      field("centralChequeNo", "Central Subsidy Cheque No.", "text", {
        required: true,
      }),
      field("stateChequeNo", "State Subsidy Cheque No.", "text", {
        required: true,
      }),
      field("agreementConfirmed", "Signed Agreement Confirmed", "select", {
        required: true,
        options: ["Yes", "No"],
      }),
    ],
  },
  cashReceipt: {
    title: "Accounts Cash Receipt",
    receiptStatus: true,
    owner: "Chetan / Sahil",
    subtitle:
      "Upload the invoice before dispatch. The signed receipt is optional.",
    holds: ["H11", "H21"],
    fields: [
      field("receiptFiles", "Signed Receipt", "files", {
        max: 2,
      }),
      field("invoiceFiles", "Invoice", "files", { required: true, max: 2 }),
    ],
  },
  // One Dispatch page for Loan, Cash and Subsidy Cheque cases (the "cashDispatch" step was merged into it, 2026-12-10).
  dispatch: {
    title: "Dispatch",
    owner: "Sameer / Jitendra",
    subtitle:
      "Record dispatch after completing the survey and the required payment steps.",
    holds: ["H10", "H11", "H12", "H21"],
    fields: [
      field("dispatchDate", "Dispatch Date", "date", { required: true }),
      // Basic BOM (owner request, 2026-12-14): the system's items with quantities (lib/materials.js: panels, inverter, structure, cables
      // from the Survey List, ACDB / DCDB / earthing), pre-filled and editable.
      field("materialList", "Material List", "materials", { required: true, defaultCalculation: "materialList" }),
      field("dispatchedBy", "Dispatched By", "text", { required: true }),
      field("deliveredBy", "Delivered By", "text", { required: true }),
      field("tpwodlReference", "TPWODL Reference (Odisha)", "text", { notForLoan: true }),
    ],
  },
  // Odisha cases only, opened by Dispatch and run in parallel with Assign Installer (see referenceOpen in lib/workflow.js).
  makeReference: {
    title: "Make Reference",
    owner: "Soniya",
    subtitle:
      "Odisha cases only: make the reference for the case in the tracking sheet, then complete this step.",
    sheetLink: {
      label: "Open the Make Reference sheet",
      url: "https://docs.google.com/spreadsheets/d/1TLt0rNYzEl3UDJskveOjVFdAN5PG-xWu0epZb2Khf5Q/edit?pli=1&gid=0#gid=0",
    },
    fields: [],
  },
  installationComplete: {
    title: "Installation Pending",
    owner: "Installer / Soniya",
    subtitle:
      "Record the installation date, installer, panel and inverter serial photos, plant geotag photo and live coordinates.",
    fields: [
      field("installationDate", "Installation Date", "date", {
        required: true,
        defaultStep: "assignInstaller",
        defaultKey: "assignDate",
        autoFrom: "Assign Installer",
      }),
      field("installerName", "Installer", "select", {
        required: true,
        master: "installer", // dropdown from Settings > System Masters > Installer; pre-filled from Assign Installer, can be changed
        defaultStep: "assignInstaller",
        defaultKey: "installerName",
        autoFrom: "Assign Installer",
      }),
      field("panelSerialFiles", "Panel Serial Photos", "files", {
        required: true,
        max: 20,
      }),
      field("inverterSerialFiles", "Inverter Serial Photo", "files", {
        required: true,
        max: 2,
      }),
      field("plantGeotagFiles", "Plant Geotag Photo", "files", {
        required: true,
        max: 2,
      }),
    ],
  },
  billDcr: {
    title: "Bill & DCR",
    owner: "Chetan",
    subtitle:
      "Submit DCR first. Reopen the pending case to upload Work Completion.",
    holds: ["H13"],
    fields: [
      field("invoiceFiles", "Invoice", "files", {
        max: 2,
        readOnlySource: "cashReceipt",
      }),
      field("dcrFiles", "DCR", "files", { required: true, max: 2 }),
      field("workCompletionFiles", "Work Completion", "files", {
        max: 2,
      }),
    ],
  },
  portalInstallation: {
    title: "Installation Submission",
    owner: "Soniya",
    subtitle:
      "Submit installation on the national portal after the installation and work completion steps.",
    fields: [
      // The PMSG Application No. and the Portal Submission Date are no longer typed: the application number is
      // already on the case (Login PMSG) and the submission date is the day this step is submitted (server).
      field("portalFiles", "Portal Submission Image", "files", {
        required: true,
        max: 5,
      }),
    ],
  },
  inspectionFile: {
    title: "Inspection Pending",
    owner: "Satya / Khemdas (CG) · Soniya (OD)",
    subtitle:
      "Two sections with different rules. Chhattisgarh: cases come back here when the JE rejects the inspection (correct and send again to Meter Installation). Odisha: upload DCR and work completion on TPWODL, then Move to Commissioning.",
    // Sub-sections of the page (owner decision, 2026-12-14): each shows only that state's cases.
    subSections: [
      { label: "Chhattisgarh (CG)", value: "Chhattisgarh" },
      { label: "Odisha", value: "Odisha" },
    ],
    holds: ["H15"],
    fields: [
      field("inspectionRoute", "Inspection Route", "select", {
        required: true,
        options: ["CSEB / CSPDCL", "TPWODL Portal"],
        defaultByState: {
          Chhattisgarh: "CSEB / CSPDCL",
          Odisha: "TPWODL Portal",
        },
        autoFrom: "case state",
      }),
      field("inspectionFiles", "Inspection File", "files", {
        required: true,
        max: 5,
        defaultSources: [
          { step: "billDcr", key: "dcrFiles" },
          { step: "billDcr", key: "workCompletionFiles" },
          { step: "installationComplete", key: "plantGeotagFiles" },
        ],
        // The popup shows the files in labelled sections (the saved value stays one list).
        groups: [
          { label: "DCR", hint: "From Bill & DCR", step: "billDcr", key: "dcrFiles" },
          { label: "Work Completion", hint: "From Bill & DCR", step: "billDcr", key: "workCompletionFiles" },
          { label: "Plant Geotag", hint: "From Installation Pending", step: "installationComplete", key: "plantGeotagFiles" },
          { label: "Additional Files", hint: "Anything else needed for the inspection" },
        ],
        autoFrom: "Bill & DCR and Installation Pending",
      }),
    ],
  },
  meterInspection: {
    title: "Meter Installation",
    owner: "Satya / Genus / Service Team / TPWODL",
    subtitle: "Upload the meter installation image and add a remark.",
    fields: [
      field("meterImages", "Meter Image", "files", { required: true, max: 5 }),
      field("meterGeotagFiles", "Geotag Image", "files", {
        max: 2,
        defaultSources: [{ step: "installationComplete", key: "plantGeotagFiles" }],
        autoFrom: "Installation Pending",
      }),
    ],
  },
  jeInspection: {
    title: "JE Site Inspection",
    owner: "DISCOM JE · Satya / Khemdas",
    subtitle: "Record the JE visit and approval before commissioning.",
    holds: ["H15"],
    fields: [
      // Not typed: the server saves the day the step is submitted (hidden in the form, kept as a table column).
      field("jeVisitDate", "JE Visit Date", "date", { hidden: true }),
      field("jeApproval", "JE Approval", "select", {
        required: true,
        options: ["Approved", "Rejected"],
      }),
    ],
  },
  generationWifi: {
    title: "Plant Commissioning",
    owner: "Service Team",
    subtitle:
      "Commission the plant and record the inverter details. The inverter ID and password are sent to the customer on WhatsApp.",
    fields: [
      field("inverterCompany", "Inverter Company", "text", { required: true }),
      field("inverterId", "Inverter ID", "text", { required: true }),
      field("inverterPassword", "Inverter Password", "text", { required: true }),
      field("wifiAvailable", "Wi-Fi Available", "select", {
        required: true,
        options: ["Yes", "No"],
      }),
      field("installationRating", "Installation Rating (kW)", "number", {
        required: true,
        defaultRow: "kwWanted",
      }),
    ],
  },
  portalInspectionApproval: {
    title: "Portal Inspection Approval",
    owner: "Soniya / National Portal",
    subtitle:
      "Auto-updated when uploaded MIS moves from Inspection to a Subsidy stage; use this form only as a manual fallback.",
    holds: ["H16", "H17"],
    fields: [
      field("portalStatus", "Status", "select", {
        required: true,
        options: ["Approved", "Revert"],
      }),
      // Asked only for Approved (the server requires it then).
      field("portalApprovalDate", "Portal Approval Date", "date", {
        showWhen: { key: "portalStatus", value: "Approved" },
      }),
    ],
  },
  finalBankFile: {
    title: "Final 30% Bank File",
    owner: "Banking Team",
    subtitle:
      "Loan only: after Plant Commissioning the case comes straight here. The plant geotag (installer), DCR and invoice (Bill & DCR) come in by themselves: download them, nothing to upload.",
    fields: [
      field("submittedDate", "Submitted Date", "date", { required: true }),
      field("finalBankFiles", "Invoice + DCR + Geotag", "files", {
        // Optional: the three files come from earlier pages; a case without them (or without extra files) still submits.
        required: false,
        max: 10,
        defaultSources: [
          { step: "billDcr", key: "invoiceFiles" },
          { step: "billDcr", key: "dcrFiles" },
          { step: "installationComplete", key: "plantGeotagFiles" },
        ],
        // Shown in labelled sections like Inspection Pending (the saved value stays one list).
        groups: [
          { label: "Plant Geotag", hint: "Uploaded by the installer (Installation Pending)", step: "installationComplete", key: "plantGeotagFiles", locked: true },
          { label: "DCR", hint: "Uploaded in Bill & DCR", step: "billDcr", key: "dcrFiles", locked: true },
          { label: "Invoice", hint: "Uploaded in Bill & DCR", step: "billDcr", key: "invoiceFiles", locked: true },
          { label: "Additional Files", hint: "Anything else the bank needs" },
        ],
        autoFrom: "Installation Pending and Bill & DCR",
      }),
    ],
  },
  finalBankPayment: {
    title: "Final 30% Received",
    owner: "Bank / Accounts",
    subtitle:
      "Record the final bank disbursal and unlock the balance commission tranche.",
    fields: [
      field("amount", "30% Amount Received (₹)", "number", { required: true }),
      field("receivedDate", "Received Date", "date", { required: true }),
    ],
  },
  subsidyRedeem: {
    title: "Subsidy Redeem",
    owner: "Soniya",
    subtitle: "Auto-updated from uploaded MIS. Cash cases arrive only after Balance Clearance; use this form as a manual fallback.",
    holds: ["H18"],
    fields: [
      field("redeemDate", "Redeem Date", "date", { required: true }),
      field("subsidyReference", "Subsidy Reference", "text", {
        required: true,
      }),
    ],
  },
  subsidyDisbursal: {
    title: "Subsidy Disbursal",
    owner: "National Portal / Accounts",
    subtitle: "Auto-updated from uploaded MIS when subsidy is disbursed; use this form as a manual fallback.",
    fields: [
      field("centralDisbursalDate", "Central Subsidy Date", "date", {
        required: true,
      }),
      field("stateDisbursalDate", "State Subsidy Date", "date"),
    ],
  },
  chequeDeposit: {
    title: "Subsidy Cheques Deposit",
    owner: "Accounts",
    subtitle:
      "Odisha cheque cases: deposit both cheques after subsidy reaches the consumer.",
    holds: ["H19"],
    fields: [
      field("centralDepositDate", "Central Cheque Deposit Date", "date", {
        required: true,
      }),
      field("stateDepositDate", "State Cheque Deposit Date", "date", {
        required: true,
      }),
      field("chequeStatus", "Cheque Status", "select", {
        required: true,
        options: ["Cleared", "Bounced"],
      }),
    ],
  },
  balanceClearance: {
    title: "Balance Clearance",
    owner: "Accounts",
    subtitle:
      "Required for every case. After clearance, CG goes to Tariff Check Required; Odisha skips Tariff.",
    holds: ["H22"],
    fields: [
      field("balanceDue", "Total Amount to Collect (₹)", "number", {
        required: true,
      }),
      field("balanceRecovered", "Amount Received (₹)", "number", {
        required: true,
      }),
      field("clearanceDate", "Clearance Date", "date", { required: true }),
    ],
  },
  handover: {
    title: "Handover",
    owner: "Service Team",
    subtitle: "After Warranty, hand over the complete customer file. Invoice, Receipt, Warranty Documents and Consumer Agreement come in by themselves from the earlier pages: download them, nothing to upload.",
    fields: [
      // Download only (`locked`): the files were uploaded at earlier pages; nothing is uploaded here, so none is required.
      field("invoiceFiles", "Invoice", "files", {
        max: 5,
        locked: true,
        defaultSources: [
          { step: "billDcr", key: "invoiceFiles" },
          { step: "cashReceipt", key: "invoiceFiles" },
        ],
        autoFrom: "From Bill & DCR / Accounts Cash Receipt",
      }),
      field("receiptFiles", "Receipt", "files", {
        max: 5,
        locked: true,
        defaultSources: [{ step: "cashReceipt", key: "receiptFiles" }],
        autoFrom: "From Accounts Cash Receipt",
      }),
      field("warrantyFiles", "Warranty Documents", "files", {
        max: 10,
        locked: true,
        defaultSources: [{ step: "warranty", key: "warrantyFiles" }],
        autoFrom: "Uploaded at the Warranty page",
      }),
      field("consumerAgreementFiles", "Consumer Agreement", "files", {
        max: 5,
        locked: true,
        defaultSources: [{ step: "agreementUpload", key: "agreementFiles" }],
        autoFrom: "From Make Agreement",
      }),
    ],
  },
};

// Loan, Cash, Installation and Closure popups have no Status dropdown: submitting completes the step.
// Kept as it is: Accounts Cash Receipt (its Receipt Status decides the result). Name Correction and Owner Change
// also have no Status: their date is the day the step is submitted.
const KEEP_STATUS = [];
for (const [key, config] of Object.entries(PROCESS_CONFIG)) {
  if (!KEEP_STATUS.includes(key) && !config.receiptStatus)
    config.noStatus = true;
}

export const CONFIGURED_STEPS = Object.keys(PROCESS_CONFIG);

// Name Correction and Owner Change above are the pages after Login PMSG.
