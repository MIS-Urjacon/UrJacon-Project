"use client";

import StepPage from "@/components/StepPage";
import ReferenceStepForm from "@/components/steps/ReferenceStepForm";
import BalanceClearanceForm from "@/components/steps/BalanceClearanceForm";
import CorrectionFileForm from "@/components/steps/CorrectionFileForm";
import { DateCell, Pill } from "@/components/ui";
import { BASE, CARRY, OUT } from "@/components/stepColumns";
import { HOLD_REASONS, PROCESS_CONFIG } from "@/lib/processConfig";
import { CORRECTION_FILE_FIELDS, correctionAssigned, correctionFileFor } from "@/lib/correctionFile";
import { pendingBillDcr } from "@/lib/workflow";

export default function ReferenceStepPage({ stepKey }) {
  const config = PROCESS_CONFIG[stepKey];
  const hasFileHandoff = Boolean(CORRECTION_FILE_FIELDS[stepKey]);
  const fileReadyColumn = {
    label: "File Ready",
    cell: (row) => {
      const file = correctionFileFor(row, stepKey);
      const readyAt = row.stage === stepKey ? file?.readyAt : row.steps?.[stepKey]?.fileReadyAt;
      if (!readyAt) return row.stage === stepKey ? <span className="text-slate-500">Pending</span> : null;
      const name = file?.readyByName ?? row.steps?.[stepKey]?.fileReadyBy;
      return (
        <div className="whitespace-nowrap">
          <Pill color="green">Ready</Pill>
          <div className="mt-1 text-xs text-slate-500">{name} · <DateCell value={readyAt} /></div>
        </div>
      );
    },
  };
  const pendingStatus = (row) => {
    const file = correctionFileFor(row, stepKey);
    if (!file?.readyAt) return <Pill color="amber">Pending File</Pill>;
    if (!correctionAssigned(row, file)) return <Pill color="blue">File Ready · Awaiting Assignment</Pill>;
    return <Pill color="green">Assigned for Completion</Pill>;
  };
  // Dispatch serves every payment mode, so "Cash or Loan" comes first (no sideways scrolling to see the mode).
  const frontLabels = stepKey === "dispatch" ? ["Cash or Loan"] : [];
  const carry = CARRY[stepKey] ?? [];
  const columns = [
    ...carry.filter((c) => frontLabels.includes(c.label)),
    BASE.bp,
    BASE.state,
    BASE.village,
    ...(hasFileHandoff ? [BASE.liaisoning] : []),
    ...carry.filter((c) => !frontLabels.includes(c.label)),
    ...(hasFileHandoff ? [fileReadyColumn] : []),
  ];
  // History: the result (done / hold reason / who submitted) plus every field the popup saved (OUT, built from the step config in stepColumns.js).
  const historyColumns = [
    {
      label: "Result",
      cell: (row) => {
        const entry = row.steps?.[stepKey];
        if (!entry) return null;
        return <Pill color={entry.status === "done" ? "green" : "red"}>{entry.status === "done" ? "Completed" : entry.holdCode || "On hold"}</Pill>;
      },
    },
    {
      label: "Hold Reason",
      tone: "red",
      cell: (row) => {
        const code = row.steps?.[stepKey]?.holdCode;
        if (!code) return null;
        const text = `${code} · ${HOLD_REASONS[code]}`;
        return <span className="block max-w-[240px] truncate" title={text}>{text}</span>;
      },
    },
    { label: "Submitted By", cell: (row) => row.steps?.[stepKey]?.submittedBy || null },
    ...(OUT[stepKey] ?? []),
  ];
  const Form = hasFileHandoff ? CorrectionFileForm : stepKey === "balanceClearance" ? BalanceClearanceForm : ReferenceStepForm;
  const subtitle = hasFileHandoff
    ? "Prepare the file and mark it ready, assign any employee, and they complete it: then the case moves to Make Agreement."
    : `${config.owner} · ${config.subtitle}`;
  const pending = stepKey === "billDcr"
    ? (row) => pendingBillDcr(row) ? <Pill color="blue">Work Completion Pending</Pill> : <Pill color="amber">DCR Pending</Pill>
    : hasFileHandoff ? pendingStatus : undefined;
  return <StepPage stepKey={stepKey} title={config.title} subtitle={subtitle} columns={columns} historyColumns={historyColumns} Form={Form} pendingStatus={pending} modalTitle={config.title} modalWidth="max-w-3xl" subSections={config.subSections} />;
}
