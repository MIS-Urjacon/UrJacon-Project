export const CORRECTION_FILE_FIELDS = {
  nameCorrection: "correctionFiles",
  ownerChange: "ownerFiles",
};

import { assigneeIds } from "@/lib/assign";

export const correctionVisit = (row, step) => row.schedule?.[step]?.timestamp ?? row.timestamp;

export function correctionFileFor(row, step) {
  const file = row.correctionFile;
  return row.stage === step && file?.step === step && file.visit === correctionVisit(row, step) ? file : null;
}

// An employee was assigned after the file became ready: that employee (or admin) completes the case.
export const correctionAssigned = (row, file) => Boolean(file?.readyAt && row.assignedAt > file.readyAt && assigneeIds(row).length > 0);
