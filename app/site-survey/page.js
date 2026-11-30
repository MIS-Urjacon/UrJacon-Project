"use client";
import StepPage from "@/components/StepPage";
import SiteSurveyForm from "@/components/steps/SiteSurveyForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";
import { surveyOpen } from "@/lib/workflow";

const columns = [BASE.bp, BASE.village, BASE.productCode, ...CARRY.siteSurvey];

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
    />
  );
}
