// Role-based page access. Safe to import from proxy.js (no Node-only APIs).
// The user's `role` field holds either "admin", the legacy "user" or a team key below.
// Teams correspond to operational responsibilities.
//   admin      : every page + Settings
//   pc         : every page and all operational data, no Settings
//   user       : every process page, no Settings (existing behaviour, unchanged)
//   management : every process page, no Settings (MD: full visibility + approvals)
//   others     : only their own pages (plus the common pages)

// Visible to every signed-in user.
export const COMMON_PAGES = ["dashboard", "assign-work", "issues-problems", "case-timeline"];

export const TEAMS = {
  marketing: {
    label: "Field Marketing / Calling",
    pages: ["leads", "call-tracker", "quotation", "runo", "chatapp"],
  },
  crm: {
    label: "CRM Head",
    pages: [
      "leads", "call-tracker", "quotation", "document-receive", "name-check", "payment-work-start",
      "loan-issue-resolution", "receive-dp", "cash-ask-payment", "cash-payment-received", "cash-approval", "runo", "chatapp",
    ],
  },
  processing: {
    label: "Processing",
    pages: [
      "document-receive", "name-check", "payment-work-start", "jansamarth", "bank-file-ready",
      "loan-issue-resolution", "agreement-upload", "name-correction", "owner-change",
    ],
  },
  login: { label: "Login (PMSG)", pages: ["login-pmsg", "name-correction", "owner-change"] },
  documentation: {
    label: "Documentation",
    pages: [
      "document-receive", "name-check", "name-correction", "owner-change", "agreement-upload", "make-reference", "portal-installation", "submit-inspection-file",
      "portal-inspection-approval", "subsidy-redeem", "subsidy-disbursal", "subsidy-cheque-ready",
      "tariff-code-check",
    ],
  },
  banking: {
    label: "Banking",
    pages: [
      "bank-file-ready", "file-submission", "loan-issue-resolution", "first-installment",
      "final-bank-file", "final-bank-payment",
    ],
  },
  accounts: {
    label: "Accounts",
    pages: [
      "cash-receipt", "receive-dp", "first-installment", "cash-payment-received", "bill-dcr",
      "subsidy-cheque-ready", "cheque-deposit", "final-bank-payment", "subsidy-disbursal", "balance-clearance",
    ],
  },
  dispatch: { label: "Dispatch", pages: ["dispatch", "cash-dispatch", "ims"] },
  service: {
    label: "Service",
    pages: [
      "site-survey", "assign-installer", "installation-complete", "generation-wifi", "warranty", "handover", "monitoring",
    ],
  },
  discom: {
    label: "DISCOM",
    pages: ["meter-install-inspection", "je-inspection", "submit-inspection-file", "tariff-code-check"],
  },
  management: { label: "Management / MD", pages: "*" },
};

export const ROLE_LABEL = {
  admin: "Admin",
  pc: "PC",
  user: "User",
  ...Object.fromEntries(Object.entries(TEAMS).map(([k, v]) => [k, v.label])),
};
export const ROLE_KEYS = Object.keys(ROLE_LABEL);

// Roles that see every operational record. Settings remains strictly admin-only.
export const hasFullDataAccess = (user) => ["admin", "pc", "management"].includes(user?.role);

// Which page (slug) each workflow step belongs to; used to guard step submits.
export const STEP_PAGE = {
  documentReceive: "document-receive", nameCheck: "name-check", login: "login-pmsg", siteSurvey: "site-survey",
  paymentWorkStart: "payment-work-start", nameCorrection: "name-correction", ownerChange: "owner-change", agreementUpload: "agreement-upload", janSamarth: "jansamarth",
  bankFileReady: "bank-file-ready", fileSubmission: "file-submission", loanIssue: "loan-issue-resolution",
  firstInstallment: "first-installment", receiveDp: "receive-dp", dispatch: "dispatch",
  cashAskPayment: "cash-ask-payment", cashPaymentReceived: "cash-payment-received",
  cashApproval: "cash-approval", subsidyChequeReady: "subsidy-cheque-ready", cashReceipt: "cash-receipt",
  cashDispatch: "cash-dispatch", assignInstaller: "assign-installer", makeReference: "make-reference", handover: "handover",
  installationComplete: "installation-complete", billDcr: "bill-dcr", portalInstallation: "portal-installation",
  inspectionFile: "submit-inspection-file", meterInspection: "meter-install-inspection",
  jeInspection: "je-inspection", generationWifi: "generation-wifi",
  portalInspectionApproval: "portal-inspection-approval", tariffCheck: "tariff-code-check",
  finalBankFile: "final-bank-file", finalBankPayment: "final-bank-payment", subsidyRedeem: "subsidy-redeem",
  subsidyDisbursal: "subsidy-disbursal", chequeDeposit: "cheque-deposit",
  balanceClearance: "balance-clearance", warranty: "warranty",
};

// Every page that can be granted (process pages, not the common ones or Settings).
export const GRANTABLE_PAGES = [...new Set(["leads", "call-tracker", "quotation", ...Object.values(STEP_PAGE), "monitoring", "ims", "runo", "chatapp"])];

// Default pages of a role: the pages a user of that role gets when nothing custom is set.
export function defaultPages(role) {
  if (role === "admin" || role === "pc" || role === "user") return [...GRANTABLE_PAGES];
  const t = TEAMS[role]?.pages;
  return t === "*" ? [...GRANTABLE_PAGES] : [...(t ?? [])];
}

// A user is { role, pages? }. `pages` (an array) is a custom list set by the admin; when it
// is missing the role's default pages apply. Settings is always admin-only.
export function canAccessPage(user, slug) {
  const role = user?.role;
  if (slug === "upload-mis") slug = "login-pmsg"; // the Upload MIS page is open to whoever can open Login PMSG
  if (slug === "call-back" || slug === "visit-required") slug = "call-tracker"; // these lists are parts of Lead Tracker
  if (role === "admin") return true;
  if (slug === "settings") return false;
  if (role === "pc") return true;
  if (COMMON_PAGES.includes(slug)) return true;
  const pages = Array.isArray(user?.pages) ? user.pages : defaultPages(role);
  // The old Cash Dispatch page was merged into Dispatch: a user who had it keeps access to the merged page.
  return pages.includes(slug) || (slug === "dispatch" && pages.includes("cash-dispatch"));
}

export const canSubmitStep = (user, step) => canAccessPage(user, STEP_PAGE[step]);

// Lead pages also write through /api/leads; only users who can open a lead page may write.
export const canWriteLeads = (user) =>
  ["leads", "call-tracker", "quotation"].some((s) => canAccessPage(user, s));

// Excel import on the Leads page (both options of the Import popup: Lead import and BP SC Number suggestions).
// It is an extra permission, not a page: admin and PC always have it, everyone else only when the admin ticks it
// (Settings > Users > Edit user > Excel import). It is kept in the user's `pages` list under this key; a role default never includes it.
export const IMPORT_PERMISSION = "leads-import";
export const canImportLeads = (user) =>
  user?.role === "admin" || user?.role === "pc" ||
  (canWriteLeads(user) && Array.isArray(user?.pages) && user.pages.includes(IMPORT_PERMISSION));

// First path segment of a URL path: "/leads/x" -> "leads".
export const slugOf = (pathname) => pathname.split("/")[1] ?? "";
