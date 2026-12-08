import { NextResponse } from "next/server";
import { getCase, readCases, saveCase } from "@/lib/store";
import { ALL_STEPS, STAGE_LABEL, TAT_DAYS, normName, nextStage, newSchedule, surveyOpen } from "@/lib/workflow";
import { evaluate } from "@/lib/validate";
import { getSession } from "@/lib/session";
import { canSubmitStep } from "@/lib/access";
import { assigneeIds, canAssign, NO_ASSIGNMENT } from "@/lib/assign";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { documentIssueReturnStep } from "@/lib/issues";
import { readUsers } from "@/lib/users";
import { logAssignments } from "@/lib/assignments";
import { useDb } from "@/lib/pg";
import { sqlCaseNumberExists } from "@/lib/sql";
import { readTatConfig } from "@/lib/tatConfig";
import { linkCaseIssue, resolveLinkedCaseIssue } from "@/lib/issueTracker";
import { CORRECTION_FILE_FIELDS, correctionAssigned, correctionFileFor, correctionVisit } from "@/lib/correctionFile";

// Submit one pipeline step for a case. On success the case moves to the next
// stage and the step's data is kept as that step's history.
export async function POST(request, { params }) {
  const { id } = await params;
  const { step, data, action, visit, fileRevision } = await request.json();
  if (!ALL_STEPS.includes(step)) {
    return NextResponse.json({ error: "Unknown step" }, { status: 400 });
  }
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canSubmitStep(me, step)) {
    return NextResponse.json({ error: "Your role cannot update this step" }, { status: 403 });
  }
  const row = await getCase(id);
  if (!row || !(await canSeeRecord(me, row))) return NextResponse.json({ error: "Case not found" }, { status: 404 });
  // A case that has not passed Login yet follows the new flow (Login -> corrections -> Agreement -> Survey / Payment).
  if (step === "login" && Number(row.workflowVersion) < 3 && !row.steps?.paymentWorkStart && !row.steps?.agreementUpload) row.workflowVersion = 3;
  // Site Survey is filled in parallel with Payment Work Start, so the case is not "at" it.
  const parallelSurvey = step === "siteSurvey" && row.stage !== "siteSurvey" && surveyOpen(row);
  if (row.stage !== step && !parallelSurvey) {
    return NextResponse.json({ error: "This case is not at this step" }, { status: 409 });
  }
  // Site Survey: the survey date and the surveyor are the day and the signed-in user, never typed.
  // Resubmitting a survey that waits for a smart meter keeps the original surveyor and date.
  const smartMeterWait = step === "siteSurvey" && row.steps?.siteSurvey?.status === "hold" && row.steps.siteSurvey.smartMeterPresent === "No" ? row.steps.siteSurvey : null;
  const surveyInput = step === "siteSurvey"
    ? smartMeterWait?.surveyorName && smartMeterWait.surveyDate
      ? { ...data, surveyDate: smartMeterWait.surveyDate, surveyorName: smartMeterWait.surveyorName, surveyorUsername: smartMeterWait.surveyorUsername ?? "" }
      : { ...data, surveyDate: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), surveyorName: me.name ?? "", surveyorUsername: me.username ?? "" }
    : data;
  const fileField = CORRECTION_FILE_FIELDS[step];
  const file = fileField ? correctionFileFor(row, step) : null;
  const now = new Date().toISOString();
  const fail = (error, status = 409) => NextResponse.json({ error }, { status });

  if (fileField) {
    // Name Correction / Owner Change in two steps. 1) "file-ready": the status changes, the case stays on this page.
    // 2) The employee chosen with Assign (or admin / management) completes it ("submit"): only then the case moves on.
    if (visit !== correctionVisit(row, step) || (fileRevision ?? null) !== (file?.revision ?? null)) {
      return fail("The file status changed. Reload the case and try again.");
    }
    if (action === "file-ready") {
      if (file?.readyAt) return fail("The file is already ready.");
      const prepared = evaluate(step, { ...data, workStatus: "Done" }, row);
      if (prepared.error) return fail(prepared.error, 400);
      if (!prepared.data[fileField]?.length) return fail("Upload at least one document before marking the file ready.", 400);
      row.correctionFile = {
        step, visit, revision: crypto.randomUUID(), readyAt: now, readyById: me.id, readyByName: me.name,
        data: prepared.data,
      };
      try {
        await saveCase(row, { checkRevision: true });
      } catch (error) {
        if (error.code === "CASE_CHANGED") return fail(error.message);
        throw error;
      }
      return NextResponse.json(row);
    }
    if (action !== "submit") return fail("Select a valid correction action.", 400);
    if (!file?.readyAt) return fail("Mark the file ready before submission.");
    if (!correctionAssigned(row, file)) return fail("Assign an employee to this case first.");
    if (!canAssign(me) && !assigneeIds(row).includes(me.id)) {
      return fail("Only the employee assigned to this case (or admin) can complete it.", 403);
    }
  }

  const result = evaluate(step, fileField ? file.data : surveyInput, row);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  if (fileField) {
    if (result.hold || !result.data[fileField]?.length) return fail("The prepared file is incomplete. Prepare it again.", 400);
    Object.assign(result.data, { fileReadyAt: file.readyAt, fileReadyBy: file.readyByName });
    delete row.correctionFile;
  }
  // Owner Change: from now on the case carries the NEW owner's name everywhere; the old name is kept (this step's
  // previousOwnerName and the case's previousCustomerNames) so both can be shown.
  if (step === "ownerChange" && !result.hold && typeof result.data.newOwnerName === "string") {
    const newName = result.data.newOwnerName.trim();
    const oldName = (row.customerName ?? "").trim();
    if (newName && oldName && normName(newName) !== normName(oldName)) {
      row.previousCustomerNames = [...(row.previousCustomerNames ?? []), { name: oldName, changedAt: now, changedBy: me.name ?? "Unknown", step: "ownerChange" }];
      row.customerName = newName;
      result.data.previousOwnerName = oldName;
    }
  }
  // The smart meter got installed: remember who confirmed it and when.
  if (smartMeterWait && !result.hold) Object.assign(result.data, { smartMeterInstalledBy: me.name ?? "", smartMeterInstalledAt: now });
  const tat = await readTatConfig(); // Settings > TAT
  let resolvedIssue = null; // a case issue fixed by this submit
  let openedIssue = null; // a case issue opened by this submit (Login Hold, JE reject, Portal revert)
  // Document Receive: a case that started without a BP SC Number gets it here (it is not step data, it belongs to the case).
  if (step === "documentReceive" && result.data.bpScNumber) {
    const bp = result.data.bpScNumber;
    delete result.data.bpScNumber;
    const taken = useDb ? await sqlCaseNumberExists(bp, row.id) : (await readCases()).some((c) => c.id !== row.id && c.bpScNumber === bp);
    if (taken) return NextResponse.json({ error: "This BP SC Number already exists on another case" }, { status: 409 });
    row.bpScNumber = bp;
  }
  // Document Receive sets the case price (price list, subsidy, system) that every later step reads.
  const priced = step === "documentReceive" ? result.data.pricing : null;
  if (priced) {
    Object.assign(row, {
      dealAmount: priced.price,
      kwWanted: priced.kw,
      productCode: priced.productCode || row.productCode || "",
      quotationCentralSubsidy: priced.centralSubsidy,
      quotationStateSubsidy: priced.stateSubsidy,
      quotationSubsidy: priced.subsidy,
      quotationGridType: priced.gridType,
      quotationDcrType: priced.dcrType,
      ...(priced.panelBrand ? { quotationPanelBrand: priced.panelBrand } : {}),
    });
  }
  row.steps = {
    ...row.steps,
    [step]: {
      ...result.data,
      status: result.hold ? "hold" : "done",
      submittedAt: now,
      submittedBy: (await getSession())?.name ?? "Unknown",
    },
  };
  if (!result.hold && parallelSurvey) {
    row.schedule = { ...row.schedule, siteSurvey: { ...(row.schedule?.siteSurvey ?? newSchedule("siteSurvey", now, tat)), actualDate: now } };
  } else if (!result.hold) {
    // Actual Date for this step; Timestamp + Planned Date for the next one.
    let next = nextStage(step, row);
    const issueReturnStep =
      step === "documentReceive" ? documentIssueReturnStep(row.issue) : null;
    // Resolve the issue at its required checkpoint and go back to the step it came from.
    if ((step === "nameCheck" && row.issue?.open) || issueReturnStep) {
      next = row.issue.fromStep;
      const resolved = { ...row.issue, open: false, resolvedAt: now, resolvedBy: row.steps[step].submittedBy };
      row.issues = (row.issues ?? []).map((i) => (i.reportedAt === resolved.reportedAt ? resolved : i));
      row.issue = resolved;
      resolvedIssue = resolved;
    }
    row.schedule = { ...row.schedule, [step]: { ...row.schedule?.[step], actualDate: now } };
    row.stage = next;
    if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT); // next step: back to automatic
    if (next in TAT_DAYS) row.schedule[next] = newSchedule(next, now, tat);
    // Login done also opens Survey List (it runs in parallel with the rest of the flow).
    if (step === "login" && row.steps.siteSurvey?.status !== "done") {
      row.schedule.siteSurvey = row.schedule.siteSurvey?.timestamp ? row.schedule.siteSurvey : newSchedule("siteSurvey", now, tat);
    }
  }
  // Login Hold: the case goes back to Document Receive (like a reported issue) and returns to Login PMSG
  // once the documents are verified again. Its explicit assignment is cleared, so Document Receive's
  // default assignee gets it.
  if (step === "login" && result.hold) {
    const saved = row.steps.login;
    const issue = {
      open: true,
      fromStep: "login",
      fromLabel: STAGE_LABEL.login,
      type: "Login / PMSG problem",
      description: [`${saved.holdCode} · ${saved.holdReason}`, saved.remark, saved.retryDate ? `Retry on ${saved.retryDate}` : ""].filter(Boolean).join(" — "),
      files: [],
      reportedAt: now,
      reportedBy: saved.submittedBy,
    };
    row.issue = issue;
    openedIssue = issue;
    row.issues = [...(row.issues ?? []), issue];
    row.stage = "documentReceive";
    if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
    row.schedule = { ...row.schedule, documentReceive: newSchedule("documentReceive", now, tat) };
  }
  // A rejected JE inspection or reverted portal approval goes back to Document Receive.
  const RETURN_ISSUE = {
    jeInspection: { type: "Site / technical issue", text: "JE rejected the site inspection" },
    portalInspectionApproval: { type: "Portal / DISCOM issue", text: "Portal reverted the inspection" },
  };
  if (RETURN_ISSUE[step] && result.hold) {
    const saved = row.steps[step];
    const issue = {
      open: true,
      fromStep: step,
      fromLabel: STAGE_LABEL[step],
      type: RETURN_ISSUE[step].type,
      description: `${RETURN_ISSUE[step].text} — ${saved.remark}`,
      files: [],
      reportedAt: now,
      reportedBy: saved.submittedBy,
    };
    row.issue = issue;
    openedIssue = issue;
    row.issues = [...(row.issues ?? []), issue];
    row.stage = "documentReceive";
    if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
    row.schedule = { ...row.schedule, documentReceive: newSchedule("documentReceive", now, tat) };
  }
  // Document Receive: a document marked "Need correction" gives this task, temporarily, to Soniya (the next step or a
  // clean resubmit clears it again: the explicit assignment is dropped when the case moves on).
  let soniya = null;
  if (step === "documentReceive" && result.hold && (result.data.correctionDocuments ?? []).length) {
    soniya = (await readUsers()).find((u) => u.active && ["soniya", "sonia"].includes(String(u.name ?? "").trim().toLowerCase().split(/\s+/)[0])) ?? null;
    if (soniya) {
      Object.assign(row, {
        assignedToIds: [soniya.id], assignedTo: soniya.id, assignedToName: soniya.name,
        assignedBy: row.steps[step].submittedBy, assignedAt: now, assignedVia: "correction",
      });
    }
  }
  try {
    await saveCase(row, { checkRevision: Boolean(fileField) });
  } catch (error) {
    if (error.code === "CASE_CHANGED") return fail(error.message);
    if (error.code === "23505" && error.constraint_name === "cases_bp_sc_number_key") {
      return NextResponse.json({ error: "This BP SC Number already exists on another case" }, { status: 409 });
    }
    throw error;
  }
  if (useDb && openedIssue) await linkCaseIssue(row, openedIssue, me);
  if (useDb && resolvedIssue) {
    await resolveLinkedCaseIssue(row.id, resolvedIssue.reportedAt, me, `Fixed in Document Receive; the case returned to ${STAGE_LABEL[row.stage] ?? row.stage}.`);
  }
  if (soniya) {
    await logAssignments([{
      recordType: "case", recordId: row.id, customerName: row.customerName ?? "", bpScNumber: row.bpScNumber ?? "",
      kind: "temporary", action: "assigned", page: "document-receive", pageLabel: "Document Receive",
      assignedById: me.id ?? "", assignedByName: row.steps[step].submittedBy,
      assignedOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), assignedAt: now,
      assignedToId: soniya.id, assignedToName: soniya.name,
    }]).catch(() => {});
  }
  return NextResponse.json(row);
}
