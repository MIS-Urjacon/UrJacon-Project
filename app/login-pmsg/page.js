"use client";
import StepPage from "@/components/StepPage";
import { Pill } from "@/components/ui";
import LoginForm from "@/components/steps/LoginForm";
import { BASE, OUT, CARRY } from "@/components/stepColumns";

const columns = [BASE.bp, BASE.village, BASE.productCode, BASE.branch, BASE.route, ...CARRY.login];

// A case sent here from Document Verification with a Name Correction / Owner Change shows that choice as its status.
const CORRECTION_LABEL = { nameCorrection: "Name Correction", ownerChange: "Owner Change" };
const pendingStatus = (row) =>
  row.pendingCorrection ? <Pill color="blue">{CORRECTION_LABEL[row.pendingCorrection] ?? "Correction"}</Pill>
  : row.steps?.login?.status === "hold" ? <Pill color="red">On hold</Pill>
  : <Pill color="amber">Pending</Pill>;

export default function LoginPmsgPage() {
  return (
    <StepPage
      stepKey="login"
      title="Login PMSG"
      subtitle="Step 7 · Log in to PMSG with the consumer OTP after document verification. After a successful login the case goes to the Name Correction / Owner Change page chosen at Document Verification, if any, and then to the Agreement."
      columns={columns}
      historyColumns={OUT.login}
      Form={LoginForm}
      modalTitle="Login Check in PMSG"
      pendingStatus={pendingStatus}
    />
  );
}
