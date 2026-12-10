import { ALL_STEPS, STAGE_LABEL, newSchedule, stepPath } from "@/lib/workflow";
import { STEP_PAGE } from "@/lib/access";
import { assigneeIds, canAssign, NO_ASSIGNMENT } from "@/lib/assign";

// Revert (Issues & Problems > Report issue > Issue Type "Revert"): a case is sent back to an EARLIER page of its own path.
// The data of that page and of every page after it (up to the case's current page) is hard deleted, and the case then goes
// forward step by step again; it never jumps back to the page it was reverted from. A Revert row in Issues & Problems
// follows it and closes when the case reaches that page again.
// A case that is Completed, has an open page issue, or is not on a step of its path cannot be reverted.
// (The Survey List runs in parallel and is never deleted or offered as a target.)

const label = (key) => STAGE_LABEL[key] ?? key;

// The pages this case can be reverted to, in order: the steps of its path before its current page.
export function revertTargets(row) {
  if (!row || row.stage === "done" || row.issue?.open) return [];
  const path = stepPath(row);
  const at = path.indexOf(row.stage);
  if (at <= 0) return [];
  // Only pages the case really went through (it has saved data or a done date there): a page it never visited, such as
  // Make Agreement on an older case, is not offered.
  const visited = (key) => Boolean(row.steps?.[key]) || Boolean(row.schedule?.[key]?.actualDate);
  return path.slice(0, at).filter((key) => key !== "siteSurvey" && ALL_STEPS.includes(key) && visited(key)).map((key) => ({
    step: key, label: label(key), doneAt: row.steps?.[key]?.submittedAt ?? null,
  }));
}

// Why this case cannot be reverted (empty = it can).
export function revertBlock(row) {
  if (!row) return "No case found for this BP SC Number";
  if (row.stage === "done") return "A completed case cannot be reverted";
  if (row.issue?.open) return "This case has an open issue; close it first";
  if (!revertTargets(row).length) return "There is no earlier page to revert this case to";
  return "";
}

// Admin, management, the default assignee(s) of the page the case is on now, or the person the case is assigned to.
export function canRevert(user, row, defaults) {
  if (canAssign(user)) return true;
  if (!user?.id) return false;
  const slug = STEP_PAGE[row?.stage];
  return (slug && (defaults?.[slug] ?? []).includes(user.id)) || assigneeIds(row).includes(user.id);
}

// Changes the case in memory: hard deletes the data of the pages from `to` up to the current page, puts the case on
// `to` with a fresh schedule and no assignment. Returns { from, removed } (removed = step keys whose stored visits must be deleted).
export function applyRevert(row, toStep, now, tat, user, reason) {
  const path = stepPath(row);
  const from = row.stage;
  const toAt = path.indexOf(toStep);
  // The chosen page and EVERY page after it on the path are cleared, also pages past the current one that already
  // hold data (older / synced cases): the case goes forward again step by step and enters each of them anew.
  const removed = path.slice(toAt).filter((key) => key !== "siteSurvey");
  const steps = { ...row.steps };
  const schedule = { ...row.schedule };
  for (const key of removed) { delete steps[key]; delete schedule[key]; }
  schedule[toStep] = newSchedule(toStep, now, tat);
  row.steps = steps;
  row.schedule = schedule;
  row.stage = toStep;
  if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
  // `fromStep` stays the first page the case was reverted from while it is still on its way back.
  const origin = row.revert?.open ? row.revert.fromStep : from;
  row.revert = { open: true, fromStep: origin, toStep, at: now, by: user.name ?? "", reason };
  return { from, origin, removed };
}

// After a step was submitted: has the case got back to the page it was reverted from (or past it)?
export function revertReached(row) {
  const r = row.revert;
  if (!r?.open) return false;
  if (row.stage === r.fromStep || row.stage === "done") return true;
  const path = stepPath(row);
  const a = path.indexOf(r.fromStep);
  // A fresh Bank 70% decision may skip the old Down Payment or Cash Receipt destination.
  if (a < 0 && ["receiveDp", "cashReceipt"].includes(r.fromStep) && path.includes("dispatch")) {
    return path.indexOf(row.stage) >= path.indexOf("dispatch");
  }
  return a >= 0 && path.indexOf(row.stage) >= a;
}
