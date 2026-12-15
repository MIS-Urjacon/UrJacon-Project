import { newSchedule, stepPath } from "@/lib/workflow";
import { assigneeIds, NO_ASSIGNMENT } from "@/lib/assign";

// PHS & Loan Decision = Rejected (owner decision, 2026-12-14): the bank rejected the loan, so the case goes back to JanSamarth and the
// loan work starts again from there (JanSamarth -> Bank File Ready -> File Submission in Bank -> PHS & Loan Decision ...).
// Like Revert (lib/revert.js) the data of JanSamarth up to and including PHS & Loan Decision is deleted and the case enters each of
// those pages anew with a fresh schedule and no assignment. Nothing is lost: the reason, the bank and the deleted data are kept on the
// case in `loanRejections` (shown as "Loan Rejected" in the JanSamarth popup).
export const LOAN_RESTART_STEP = "janSamarth";
export const LOAN_DECISION_STEP = "loanIssue";

// The pages to clear, in path order (empty = this case's path has no JanSamarth / PHS page, so the old behaviour (hold) applies).
export function loanRestartPages(row) {
  const path = stepPath(row);
  const from = path.indexOf(LOAN_RESTART_STEP);
  const to = path.indexOf(LOAN_DECISION_STEP);
  return from >= 0 && to >= from ? path.slice(from, to + 1) : [];
}

// Changes the case in memory. Returns { removed, rejectedStep } (removed = step keys whose stored visits must be deleted), or null
// when the case cannot go back (nothing is changed then).
export function applyLoanRejection(row, now, tat, user) {
  const removed = loanRestartPages(row);
  if (!removed.length) return null;
  const rejectedStep = row.steps?.[LOAN_DECISION_STEP];
  const bank = row.steps?.bankFileReady?.bank ? row.steps.bankFileReady : row.steps?.fileSubmission;
  const previous = {};
  for (const key of removed) if (row.steps?.[key]) previous[key] = row.steps[key];
  const steps = { ...row.steps };
  const schedule = { ...row.schedule };
  for (const key of removed) { delete steps[key]; delete schedule[key]; }
  schedule[LOAN_RESTART_STEP] = newSchedule(LOAN_RESTART_STEP, now, tat);
  row.steps = steps;
  row.schedule = schedule;
  row.stage = LOAN_RESTART_STEP;
  if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
  row.loanRejections = [...(row.loanRejections ?? []), {
    at: now,
    by: user?.name ?? rejectedStep?.submittedBy ?? "",
    reason: rejectedStep?.rejectionReason ?? "",
    bank: bank?.bank ?? "",
    branch: bank?.bankBranch ?? "",
    previous,
  }];
  return { removed, rejectedStep };
}
