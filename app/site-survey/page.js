"use client";
import StepPage from "@/components/StepPage";
import { Pill } from "@/components/ui";
import SiteSurveyForm from "@/components/steps/SiteSurveyForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";
import { surveyOpen } from "@/lib/workflow";

// Office chosen at Lead Tracker (Visit required), shown right after Assigned To.
const officeCol = { label: "Office", cell: (r) => (r.officeCode ? (r.officeAddress ? `${r.officeCode} · ${r.officeAddress}` : r.officeCode) : null) };

const columns = [BASE.bp, BASE.village, BASE.productCode, ...CARRY.siteSurvey];

// A survey saved with "Smart Meter Present? No" stays in Pending until the smart meter is installed.
const smartMeterWaiting = (row) => row.steps?.siteSurvey?.status === "hold" && row.steps.siteSurvey.smartMeterPresent === "No";
const pendingStatus = (row) => (smartMeterWaiting(row) ? <Pill color="amber">Smart meter needed</Pill> : <Pill color="amber">Pending</Pill>);

export default function SiteSurveyPage() {
  return (
    <StepPage
      stepKey="siteSurvey"
      title="Survey List"
      subtitle="Step 8 · Opens as soon as Login PMSG is done and runs alongside Payment Work Start. It must be completed before Dispatch; the survey report is the material list used at Dispatch."
      columns={columns}
      historyColumns={OUT.siteSurvey}
      Form={SiteSurveyForm}
      modalTitle="Survey List"
      isPending={surveyOpen}
      pendingStatus={pendingStatus}
      statusFirst
      afterAssigned={[officeCol]}
    />
  );
}
