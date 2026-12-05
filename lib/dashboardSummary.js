// Dashboard numbers, counted on the SERVER. GET /api/dashboard sends only these counts plus the few rows the page
// lists (top priorities, recent activity), instead of one small record per lead and case (about 300 KB for 1,300 cases).
// The rules are the ones the page used to apply in the browser; they have not changed.
import { CASH_FLOW, CLOSURE_FLOW, FLOW, INSTALL_FLOW, LOAN_FLOW, STAGE_LABEL, agreementFirst, hasTat, tatFor } from "@/lib/workflow";
import { plannedDateFor } from "@/lib/tat";
import { leadStageLabel } from "@/lib/leadConstants";

// The stages of each Operational pipeline row (the page adds the icon, colour and hint).
export const GROUP_STAGES = {
  process: [...FLOW, "documentReceive", "nameCorrection", "ownerChange"],
  loan: LOAN_FLOW,
  cash: CASH_FLOW.filter((stage) => stage !== "cashReceipt"),
  payment: ["subsidyChequeReady", "cashReceipt"],
  installation: INSTALL_FLOW,
  closure: CLOSURE_FLOW,
};

// How many priority rows the page shows; it also says how many more there are.
export const PRIORITY_SHOWN = 6;
const RECENT_SHOWN = 8;
const BALANCE_SHOWN = 6;

// Priority and activity rows carry `stage` (the page it belongs to); the page turns it into a link (`stageHref`).
// A row with no stage belongs to the Leads page.
export function summarizeDashboard(leads, cases, recentCaseSteps, now, tat) {
  const openLeads = leads.filter((lead) => lead.status === "open");
  const convertedLeads = leads.filter((lead) => lead.status === "converted");
  const activeCases = cases.filter((row) => row.stage !== "done");
  const completedCases = cases.filter((row) => row.stage === "done");
  const dueLeads = openLeads.filter((lead) => lead.nextFollowUp && new Date(lead.nextFollowUp).getTime() <= now);
  const interestedLeads = openLeads.filter((lead) => lead.temperature === "Interested");
  const holdCases = activeCases.filter((row) => row.steps?.[row.stage]?.status === "hold");
  // Planned Date of a waiting case: from its Timestamp and the page's current TAT rule (Settings > TAT) when known.
  const plannedOf = (row) => {
    const sch = row.schedule?.[row.stage];
    return sch?.timestamp && tat ? plannedDateFor(sch.timestamp, tatFor(row.stage, tat), tat.workingHours) : sch?.plannedDate;
  };
  const overdueCases = activeCases.filter((row) => {
    const planned = plannedOf(row);
    return hasTat(row.stage, tat) && planned && new Date(planned).getTime() < now;
  });
  const paymentMode = (row) => row.steps?.paymentWorkStart?.cashOrLoan || row.preferredPaymentMode;
  const loanCases = cases.filter((row) => paymentMode(row) === "Loan");
  const cashCases = cases.filter((row) => paymentMode(row) === "Cash");
  const activeLoanCases = activeCases.filter((row) => paymentMode(row) === "Loan");
  const activeCashCases = activeCases.filter((row) => paymentMode(row) === "Cash");
  const groupCounts = Object.fromEntries(Object.entries(GROUP_STAGES).map(([key, stages]) => [key, activeCases.filter((row) => (row.stage === "agreementUpload" && agreementFirst(row) ? key === "process" : stages.includes(row.stage))).length]));
  // A sent quotation returns the lead to Call Tracker, so "Quotation sent" counts by quotation status;
  // leads still awaiting or revising a quotation stay under "Contacted".
  const quotationSent = (lead) => lead.quotationStatus === "sent" && ["contacted", "quotation"].includes(lead.leadStage);
  const leadStageCounts = {
    new: openLeads.filter((lead) => lead.leadStage === "new").length,
    contacted: openLeads.filter((lead) => ["contacted", "quotation"].includes(lead.leadStage) && !quotationSent(lead)).length,
    quotation: openLeads.filter(quotationSent).length,
    documentsReady: openLeads.filter((lead) => lead.leadStage === "documentsReady").length,
  };
  const temperatureCounts = Object.fromEntries(["Interested", "Follow up Required", "Not Interested"].map((temperature) => [temperature, openLeads.filter((lead) => lead.temperature === temperature).length]));

  // Cases with a pending balance (largest first), and active cases by state.
  const balanceCases = cases.filter((row) => row.balance).sort((a, b) => b.balance.remaining - a.balance.remaining);
  const stateMap = new Map();
  for (const row of activeCases) stateMap.set(row.state || "Not set", (stateMap.get(row.state || "Not set") || 0) + 1);
  const stateCounts = [...stateMap].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);

  // A reported issue sits at Document Verification; it is listed once, as an issue.
  const hasOpenIssue = (row) => Boolean(row.issue?.open);
  const priorities = [
    ...dueLeads.map((lead) => ({ key: `lead-${lead.id}`, type: "Follow-up due", color: "rose", title: lead.customerName, meta: `${lead.id} · ${lead.mobile}`, time: lead.nextFollowUp, stage: null })),
    ...activeCases.filter(hasOpenIssue).map((row) => ({ key: `issue-${row.id}`, type: "Open issue", color: "rose", title: row.customerName, meta: `${row.id} · ${row.issue.type} · from ${row.issue.fromLabel}`, time: row.issue.reportedAt, stage: "documentReceive" })),
    ...holdCases.filter((row) => !hasOpenIssue(row)).map((row) => ({ key: `hold-${row.id}`, type: "On hold", color: "amber", title: row.customerName, meta: `${row.id} · ${STAGE_LABEL[row.stage]}`, time: row.steps?.[row.stage]?.submittedAt, stage: row.stage })),
    ...overdueCases.filter((row) => !hasOpenIssue(row) && !holdCases.some((hold) => hold.id === row.id)).map((row) => ({ key: `overdue-${row.id}`, type: "Past planned date", color: "red", title: row.customerName, meta: `${row.id} · ${STAGE_LABEL[row.stage]}`, time: plannedOf(row), stage: row.stage })),
  ].sort((a, b) => new Date(a.time || 0) - new Date(b.time || 0));

  const leadActivity = leads.map((lead) => ({ key: `lead-${lead.id}-${lead.updatedAt}`, title: lead.status === "converted" ? "Lead converted to case" : lead.status === "lost" ? "Lead marked lost" : "Lead updated", detail: lead.status === "open" ? leadStageLabel(lead) : lead.status, customer: lead.customerName, reference: lead.id, owner: lead.updatedBy || lead.createdBy, time: lead.updatedAt || lead.timestamp, stage: null }));
  const caseActivity = recentCaseSteps.map((entry) => ({ key: `${entry.caseId}-${entry.step}-${entry.at}`, title: `${STAGE_LABEL[entry.step] ?? entry.step} completed`, detail: entry.status === "hold" ? "Saved on hold" : "Moved to next stage", customer: entry.customerName, reference: entry.caseId, owner: entry.by, time: entry.at, stage: entry.step }));
  const recentActivity = [...leadActivity, ...caseActivity].filter((item) => item.time).sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, RECENT_SHOWN);

  return {
    counts: {
      openLeads: openLeads.length,
      convertedLeads: convertedLeads.length,
      activeCases: activeCases.length,
      completedCases: completedCases.length,
      dueLeads: dueLeads.length,
      interestedLeads: interestedLeads.length,
      holdCases: holdCases.length,
      overdueCases: overdueCases.length,
      loanCases: loanCases.length,
      cashCases: cashCases.length,
      activeLoanCases: activeLoanCases.length,
      activeCashCases: activeCashCases.length,
      totalLeads: leads.length,
      totalCases: cases.length,
      conversionRate: leads.length ? Math.round((convertedLeads.length / leads.length) * 100) : 0,
      totalLiveWork: openLeads.length + activeCases.length,
      attentionCount: priorities.length,
      groupCounts,
      leadStageCounts,
      temperatureCounts,
    },
    balance: {
      count: balanceCases.length,
      remaining: balanceCases.reduce((sum, row) => sum + row.balance.remaining, 0),
      rows: balanceCases.slice(0, BALANCE_SHOWN).map((row) => ({ id: row.id, customer: row.customerName, ...row.balance })),
    },
    stateCounts,
    priorities: priorities.slice(0, PRIORITY_SHOWN),
    recentActivity,
  };
}
