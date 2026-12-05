// The small slice of each lead / case that the Dashboard needs (not the whole record: no step forms, files or
// quotation data). The same shape comes from the database query (`queryDashboard`) and from the JSON fallback,
// so `summarizeDashboard()` in lib/dashboardSummary.js works on either.

export function slimLead(lead) {
  return {
    id: lead.id,
    status: lead.status,
    leadStage: lead.leadStage,
    temperature: lead.temperature,
    nextFollowUp: lead.nextFollowUp,
    quotationStatus: lead.quotationStatus,
    quotationRevision: lead.quotationRevision,
    customerName: lead.customerName,
    mobile: lead.mobile,
    updatedAt: lead.updatedAt,
    timestamp: lead.timestamp,
    updatedBy: lead.updatedBy,
    createdBy: lead.createdBy,
  };
}

// parts: what summarizeDashboard() reads of a case. held = the case's current page was saved on hold.
// Pending balance of a case (Balance Clearance), the same rule the old Reports page used: only a case that has a
// Balance Clearance entry and a remaining amount above zero.
export function balanceOf(entry, dealAmount) {
  if (!entry) return null;
  const total = Number(entry.totalAmount ?? entry.balanceDue ?? dealAmount ?? 0);
  const received = Number(entry.amountReceived ?? entry.balanceRecovered ?? 0);
  const remaining = Math.max(0, Number(entry.remainingBalance ?? total - received));
  return remaining > 0 ? { total, received, remaining } : null;
}

export function slimCaseParts({ id, customerName, stage, workflowVersion, preferredPaymentMode, payMode, held, heldAt, planned, arrived, issue, state, balance }) {
  const steps = {};
  if (held) steps[stage] = { status: "hold", submittedAt: heldAt };
  if (payMode) steps.paymentWorkStart = { ...steps.paymentWorkStart, cashOrLoan: payMode };
  return {
    id, stage, customerName, workflowVersion, preferredPaymentMode,
    state: state || "",
    ...(balance ? { balance } : {}),
    steps,
    schedule: planned ? { [stage]: { plannedDate: planned, ...(arrived ? { timestamp: arrived } : {}) } } : {},
    ...(issue ? { issue } : {}),
  };
}

// From a full (normalized) case record.
export function slimCase(c) {
  const current = c.steps?.[c.stage];
  return slimCaseParts({
    id: c.id, customerName: c.customerName, stage: c.stage, workflowVersion: c.workflowVersion,
    preferredPaymentMode: c.preferredPaymentMode,
    payMode: c.steps?.paymentWorkStart?.cashOrLoan,
    held: current?.status === "hold", heldAt: current?.submittedAt,
    planned: c.schedule?.[c.stage]?.plannedDate,
    arrived: c.schedule?.[c.stage]?.timestamp,
    state: c.state,
    balance: balanceOf(c.steps?.balanceClearance, c.dealAmount),
    issue: c.issue?.open ? { open: true, type: c.issue.type, fromLabel: c.issue.fromLabel, reportedAt: c.issue.reportedAt } : null,
  });
}

// Submitted steps of a full case, for Recent activity.
export function caseActivity(c) {
  return Object.entries(c.steps ?? {})
    .filter(([, entry]) => entry?.submittedAt && !entry.derived)
    .map(([step, entry]) => ({ caseId: c.id, customerName: c.customerName, step, status: entry.status, by: entry.submittedBy, at: entry.submittedAt }));
}

// Only the newest few are shown.
export const RECENT_LIMIT = 8;
export const newestActivity = (list) => list.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, RECENT_LIMIT);
