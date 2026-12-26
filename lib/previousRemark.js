// The remark written on the page a case came from, shown on the next page (table column and popup details).
// Safe to import on the client and the server.
import { ALL_STEPS, PARALLEL_STEPS, STAGE_LABEL } from "@/lib/workflow";

// Shorter names where the page label is long, or where a column with that name already exists on some pages
// (the same name keeps the same value from being shown twice).
const NAMES = { nameCheck: "Document Verification", login: "Login", cashAskPayment: "Ask Payment" };

export const remarkLabel = (step) => `${NAMES[step] ?? STAGE_LABEL[step] ?? step} Remark`;

// The page the case was on just before `stepKey`: the latest page submitted up to the time the case arrived here.
export function previousStep(row, stepKey) {
  const arrived = Date.parse(row?.schedule?.[stepKey]?.timestamp ?? "");
  if (!arrived) return "";
  let best = "";
  let bestAt = 0;
  for (const [key, data] of Object.entries(row.steps ?? {})) {
    if (key === stepKey || PARALLEL_STEPS.includes(key) || !ALL_STEPS.includes(key)) continue;
    const at = Date.parse(data?.submittedAt ?? "");
    if (!at || at > arrived) continue;
    // Same time (imported cases): the page later in the pipeline wins.
    if (at > bestAt || (at === bestAt && ALL_STEPS.indexOf(key) > ALL_STEPS.indexOf(best))) {
      best = key;
      bestAt = at;
    }
  }
  return best;
}

export function remarkOf(row, step) {
  const data = row?.steps?.[step];
  if (!data) return "";
  if (step === "siteSurvey") return data.surveyorRemarks || data.remark || "";
  // A verification that found a correction: its reason is the remark when nothing else was written.
  if (step === "nameCheck") return data.remark || data.correctionReason || "";
  return data.remark || "";
}

// [[label, value]] for the popup's Important details; empty when the previous page left no remark.
export function previousRemarkItems(row, stepKey) {
  const step = previousStep(row, stepKey);
  const text = step ? remarkOf(row, step) : "";
  return text ? [[remarkLabel(step), text]] : [];
}
