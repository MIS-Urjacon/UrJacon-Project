import { JE_REJECT_TARGET, newSchedule } from "@/lib/workflow";
import { assigneeIds, NO_ASSIGNMENT } from "@/lib/assign";

// JE Site Inspection = Rejected (owner decision, 2026-12-14, Chhattisgarh cases): the case goes back to Inspection Pending with the
// JE's correction remark and the inspection work starts again (Inspection Pending -> Meter Installation -> JE Site Inspection), like a
// Revert: the data of those three pages is deleted and the case enters each of them anew with a fresh schedule and no assignment.
// Nothing is lost: the remark, who rejected and the deleted data are kept on the case in `jeRejections` (shown as "JE Correction
// Remark" in the Inspection Pending popup). It no longer goes to Document Receive as an issue.
export const JE_RESTART_PAGES = [JE_REJECT_TARGET, "meterInspection", "jeInspection"];
export const JE_DECISION_STEP = "jeInspection";

// Changes the case in memory. Returns { removed, rejectedStep } (removed = step keys whose stored visits must be deleted).
export function applyJeRejection(row, now, tat, user) {
  const rejectedStep = row.steps?.[JE_DECISION_STEP];
  const previous = {};
  for (const key of JE_RESTART_PAGES) if (row.steps?.[key]) previous[key] = row.steps[key];
  const steps = { ...row.steps };
  const schedule = { ...row.schedule };
  for (const key of JE_RESTART_PAGES) { delete steps[key]; delete schedule[key]; }
  schedule[JE_REJECT_TARGET] = newSchedule(JE_REJECT_TARGET, now, tat);
  row.steps = steps;
  row.schedule = schedule;
  row.stage = JE_REJECT_TARGET;
  if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
  row.jeRejections = [...(row.jeRejections ?? []), {
    at: now,
    by: user?.name ?? rejectedStep?.submittedBy ?? "",
    remark: rejectedStep?.remark ?? "",
    previous,
  }];
  return { removed: JE_RESTART_PAGES, rejectedStep };
}
