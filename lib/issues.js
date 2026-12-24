// JE rejections and portal reverts can be resolved directly at Document Receive.
export function documentIssueReturnStep(issue) {
  if (!issue?.open) return null;
  return ["login", "jeInspection", "portalInspectionApproval"].includes(issue.fromStep)
    ? issue.fromStep
    : null;
}

export const ISSUE_TYPES = [
  "Login / PMSG problem",
  "Document or name mismatch",
  "Customer not responding",
  "Portal / DISCOM issue",
  "Bank / loan issue",
  "Payment issue",
  "Site / technical issue",
  "Other",
];

// Issue Types that do not move the case: they are only tracked in Issues & Problems (Report Issue popup of the step pages and of
// Issues & Problems). The ISSUE_TYPES above send the case to Document Receive.
export const TRACKER_TYPES = ["Fix deal", "Service Issue"];
// The Issue Type filter of Issues & Problems. "Customer issue" = a saved row with no type.
// "Technical Issue" is a Report Type of its own in Issues & Problems (not in the step pages' dropdown); it does not move the case either.
export const TECHNICAL_TYPE = "Technical Issue";
export const SAVED_TYPES = [...TRACKER_TYPES, TECHNICAL_TYPE]; // what POST /api/issue-tracker may store as issue_type
export const ISSUE_KINDS = [...SAVED_TYPES, ...ISSUE_TYPES, "Revert", "Customer issue"];

export const issueFilePattern = /^\/api\/files\/(?:[A-Za-z-]+\/)?[a-f0-9-]{36}\.(jpg|png|webp|gif|pdf)$/;
