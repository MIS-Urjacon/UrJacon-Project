"use client";

import StepPage from "@/components/StepPage";
import ReferenceStepForm from "@/components/steps/ReferenceStepForm";
import BalanceClearanceForm from "@/components/steps/BalanceClearanceForm";
import { Pill } from "@/components/ui";
import { BASE, CARRY, OUT } from "@/components/stepColumns";
import { HOLD_REASONS, PROCESS_CONFIG } from "@/lib/processConfig";

export default function ReferenceStepPage({ stepKey }) {
  const config = PROCESS_CONFIG[stepKey];
  const columns = [
    BASE.bp,
    BASE.state,
    BASE.village,
    ...(CARRY[stepKey] ?? []),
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
  const Form = stepKey === "balanceClearance" ? BalanceClearanceForm : ReferenceStepForm;
  return <StepPage stepKey={stepKey} title={config.title} subtitle={`${config.owner} · ${config.subtitle}`} columns={columns} historyColumns={historyColumns} Form={Form} modalTitle={config.title} modalWidth="max-w-3xl" />;
}
