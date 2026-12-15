"use client";
import ReferenceStepPage from "@/components/ReferenceStepPage";

// Odisha cases only. Opens after Dispatch and runs beside Assign Installer; the case does not move when this is submitted.
export default function MakeReferencePage() {
  return <ReferenceStepPage stepKey="makeReference" />;
}
