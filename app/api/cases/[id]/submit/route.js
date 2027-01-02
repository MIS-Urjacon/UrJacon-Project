import { NextResponse } from "next/server";
import { getCase, readCases, saveCase } from "@/lib/store";
import { ALL_STEPS, STAGE_LABEL, TAT_DAYS, billDcrVisit, normName, nextStage, newSchedule, pendingBillDcr, surveyOpen, referenceOpen, tariffOpen, loginAfterCorrection } from "@/lib/workflow";
import { revertReached } from "@/lib/revert";
import { evaluate } from "@/lib/validate";
import { getSession } from "@/lib/session";
import { canSubmitStep } from "@/lib/access";
import { assigneeIds, canAssign, NO_ASSIGNMENT } from "@/lib/assign";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { documentIssueReturnStep } from "@/lib/issues";
import { readUsers } from "@/lib/users";
import { logAssignments } from "@/lib/assignments";
import { tx, useDb } from "@/lib/pg";
import { pageTable, sqlCaseNumberExists, sqlSaveCase } from "@/lib/sql";
import { applyLoanRejection } from "@/lib/loanRejection";
import { applyJeRejection } from "@/lib/jeRejection";
import { readTatConfig } from "@/lib/tatConfig";
import { linkCaseIssue, resolveLinkedCaseIssue, resolveRevert } from "@/lib/issueTracker";
import { notifyAfterSubmit } from "@/lib/whatsapp/events";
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
  // Make Reference (Odisha only) runs beside Assign Installer, so the case is not "at" it either.
  const parallelReference = step === "makeReference" && row.stage !== "makeReference" && referenceOpen(row);
  // Tariff Check runs beside Final 30% for a Chhattisgarh Loan case (see tariffOpen): the case's stage does not change.
  const parallelTariff = step === "tariffCheck" && row.stage !== "tariffCheck" && tariffOpen(row);
  if (row.stage !== step && !parallelSurvey && !parallelReference && !parallelTariff) {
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
  const isBillDcr = step === "billDcr";
  const billDcrDraft = isBillDcr ? pendingBillDcr(row) : null;
  if (isBillDcr) {
    if (visit !== billDcrVisit(row) || (fileRevision ?? null) !== (billDcrDraft?.revision ?? null)) {
      return fail("The DCR status changed. Reload the case and try again.");
    }
    if (action === "save-dcr") {
      if (billDcrDraft) return fail("DCR is already saved. Reopen the case to upload Work Completion.");
      const prepared = evaluate(step, { dcrFiles: data?.dcrFiles }, row);
      if (prepared.error) return fail(prepared.error, 400);
      row.billDcrDraft = { visit, revision: crypto.randomUUID(), dcrFiles: prepared.data.dcrFiles };
      try {
        await saveCase(row, { checkRevision: true });
      } catch (error) {
        if (error.code === "CASE_CHANGED") return fail(error.message);
        throw error;
      }
      return NextResponse.json(row);
    }
    if (action !== "complete-bill-dcr") return fail("Select a valid Bill & DCR action.", 400);
    if (!billDcrDraft) return fail("Submit DCR before uploading Work Completion.");
  }

  if (fileField) {
    // Name Correction / Owner Change in two steps. 1) "file-ready": the status changes, the case stays on this page.
    // 2) The employee chosen with Assign (or admin / management) completes it ("submit"): only then the case moves on.
    if (visit !== correctionVisit(row, step) || (fileRevision ?? null) !== (file?.revision ?? null)) {
      return fail("The file status changed. Reload the case and try again.");
    }
    if (action === "file-ready") {
      if (file?.readyAt) return fail("The file is already ready.");
      const prepared = evaluate(step, { ...data, [fileField]: [], workStatus: "Done" }, row);
      if (prepared.error) return fail(prepared.error, 400);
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

  const result = evaluate(step, fileField
    ? { ...file.data, [fileField]: data?.[fileField] ?? file.data[fileField] }
    : isBillDcr ? { ...data, dcrFiles: billDcrDraft.dcrFiles } : surveyInput, row);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  if (isBillDcr) {
    if (!result.data.workCompletionFiles?.length) return fail("Upload a Work Completion image.", 400);
    delete row.billDcrDraft;
  }
  if (fileField) {
    if (result.hold || !result.data[fileField]?.length) return fail("Upload at least one document before completing this step.", 400);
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
  // Login after a Name Correction / Owner Change was chosen at Document Verification: the choice is kept as the login route, so the
  // case goes to that page next (nextStage) and then to the Agreement.
  if (step === "login" && !result.hold && row.pendingCorrection) {
    result.data.route = row.pendingCorrection;
    row.pendingCorrection = "";
  }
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
  // A case verified before it has logged in follows version 4: corrections first, then Login, then Make Agreement + Survey List.
  if (step === "nameCheck" && row.steps.login?.status !== "done" && !row.steps.paymentWorkStart && !row.steps.agreementUpload) row.workflowVersion = 4;
  if (!result.hold && parallelSurvey) {
    row.schedule = { ...row.schedule, siteSurvey: { ...(row.schedule?.siteSurvey ?? newSchedule("siteSurvey", now, tat)), actualDate: now } };
  } else if (!result.hold && parallelReference) {
    row.schedule = { ...row.schedule, makeReference: { ...(row.schedule?.makeReference ?? newSchedule("makeReference", now, tat)), actualDate: now } };
  } else if (!result.hold && parallelTariff) {
    row.schedule = { ...row.schedule, tariffCheck: { ...(row.schedule?.tariffCheck ?? newSchedule("tariffCheck", now, tat)), actualDate: now } };
  } else if (step === "nameCheck" && result.hold) {
    // Document Verification found a document that needs correction. By the correction type: Document Correction goes back to Document
    // Receive (the corrected document is uploaded again and the case returns here); Name Correction / Owner Change go to their own
    // page, then Login PMSG (version 4). A case that had already logged in keeps the older Login -> correction page order.
    // The reason is kept (correctionHistory) so every later page can show it.
    const type = result.data.correctionType;
    const chosen = type === "Name Correction" ? "nameCorrection" : type === "Owner Change" ? "ownerChange" : "";
    const correctionNow = chosen && loginAfterCorrection(row);
    const target = chosen ? (correctionNow ? chosen : "login") : "documentReceive";
    row.pendingCorrection = correctionNow ? "" : chosen;
    row.correctionHistory = [...(row.correctionHistory ?? []), {
      at: now, by: row.steps.nameCheck.submittedBy, type, reason: result.data.correctionReason, documents: result.data.correctionDocuments ?? [], remark: result.data.remark ?? "",
    }];
    if (target !== "documentReceive") {
      // The verification itself is finished; the correction page / Login PMSG follows (no second verification).
      row.steps.nameCheck = { ...row.steps.nameCheck, status: "done" };
      row.schedule = { ...row.schedule, nameCheck: { ...row.schedule?.nameCheck, actualDate: now } };
      if (!loginAfterCorrection(row) && row.steps.siteSurvey?.status !== "done") row.schedule.siteSurvey ??= newSchedule("siteSurvey", now, tat); // older order: Survey List opens now too
    }
    row.stage = target;
    row.schedule = { ...row.schedule, [target]: newSchedule(target, now, tat) };
    if (assigneeIds(row).length) Object.assign(row, NO_ASSIGNMENT);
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
    // Dispatch of an Odisha case also opens Make Reference (it runs beside Assign Installer; the case itself moves on as usual).
    if (step === "dispatch" && row.state === "Odisha" && row.steps.makeReference?.status !== "done") {
      row.schedule.makeReference = row.schedule.makeReference?.timestamp ? row.schedule.makeReference : newSchedule("makeReference", now, tat);
    }
    // Plant Commissioning of a Chhattisgarh Loan case also opens Tariff Check beside Final 30% Bank File (it blocks nothing; owner decision 2026-12-15).
    if (step === "generationWifi" && row.state === "Chhattisgarh" && row.steps?.paymentWorkStart?.cashOrLoan === "Loan" && row.steps.tariffCheck?.status !== "done") {
      row.tariffParallel = true;
      row.schedule.tariffCheck = row.schedule.tariffCheck?.timestamp ? row.schedule.tariffCheck : newSchedule("tariffCheck", now, tat);
    }
    // Login Done opens Survey List beside Make Agreement (a case on the older order: already at Document Verification).
    if ((step === "login" || (step === "nameCheck" && !loginAfterCorrection(row))) && row.steps.siteSurvey?.status !== "done") {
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
  // A reverted portal approval goes back to Document Receive. (A rejected JE inspection goes back to Inspection Pending, below.)
  const RETURN_ISSUE = {
    portalInspectionApproval: { type: "DISCOM", text: "Portal reverted the inspection" },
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
  // PHS & Loan Decision = Rejected: the bank said no, so the case goes back to JanSamarth and the loan work starts again from there
  // (lib/loanRejection.js). A case whose path has no JanSamarth keeps the old behaviour (stays on hold here).
  const loanRejected = step === "loanIssue" && result.hold && result.data.loanDecision === "Rejected" ? applyLoanRejection(row, now, tat, me) : null;
  // JE Site Inspection = Rejected: back to Inspection Pending with the JE's remark; Meter -> JE run again (lib/jeRejection.js).
  const jeRejected = step === "jeInspection" && result.hold ? applyJeRejection(row, now, tat, me) : null;
  // A reverted case that has got back to the page it was reverted from: its Revert row in Issues & Problems goes to History.
  let revertClosed = null;
  if (!result.hold && row.revert?.open && revertReached(row)) {
    revertClosed = row.revert;
    row.revert = { ...row.revert, open: false, closedAt: now };
  }
  // Document Verification: a document marked "Correction Required" sends the case back to Document Receive and gives this task,
  // temporarily, to Soniya (the next step clears it again: the explicit assignment is dropped when the case moves on).
  let soniya = null;
  if (step === "nameCheck" && result.hold && row.stage === "documentReceive" && (result.data.correctionDocuments ?? []).length) {
    soniya = (await readUsers()).find((u) => u.active && ["soniya", "sonia"].includes(String(u.name ?? "").trim().toLowerCase().split(/\s+/)[0])) ?? null;
    if (soniya) {
      Object.assign(row, {
        assignedToIds: [soniya.id], assignedTo: soniya.id, assignedToName: soniya.name,
        assignedBy: row.steps[step].submittedBy, assignedAt: now, assignedVia: "correction",
      });
    }
  }
  try {
    const cleared = loanRejected ?? jeRejected;
    if (cleared && useDb) {
      // The pages that were cleared lose their stored visits in the same transaction that saves the case (like Revert).
      await tx(async (sql) => {
        for (const key of cleared.removed) {
          const table = pageTable(key);
          if (table) await sql`delete from ${sql(table)} where case_id = ${row.id}`;
        }
        await sqlSaveCase(row, sql);
      });
    } else {
      await saveCase(row, { checkRevision: Boolean(fileField) || isBillDcr });
    }
  } catch (error) {
    if (error.code === "CASE_CHANGED") return fail(error.message);
    if (error.code === "23505" && error.constraint_name === "cases_bp_sc_number_key") {
      return NextResponse.json({ error: "This BP SC Number already exists on another case" }, { status: 409 });
    }
    throw error;
  }
  if (useDb && openedIssue) await linkCaseIssue(row, openedIssue, me);
  // WhatsApp to the customer (never blocks or fails the step; logged in whatsapp_messages).
  // (After a loan rejection the PHS page was cleared from the case; the message still needs its submit time to be sent once per rejection.)
  await notifyAfterSubmit({ step, hold: result.hold, data: result.data, row: loanRejected ? { ...row, steps: { ...row.steps, loanIssue: loanRejected.rejectedStep } } : row });
  if (useDb && resolvedIssue) {
    await resolveLinkedCaseIssue(row.id, resolvedIssue.reportedAt, me, `Fixed in Document Receive; the case returned to ${STAGE_LABEL[row.stage] ?? row.stage}.`);
  }
  if (useDb && revertClosed?.issueId) {
    await resolveRevert(revertClosed.issueId, me, `The case reached ${STAGE_LABEL[row.stage] ?? row.stage} again after the revert from ${STAGE_LABEL[revertClosed.fromStep] ?? revertClosed.fromStep}.`);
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
