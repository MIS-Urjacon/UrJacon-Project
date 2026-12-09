import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { getIssue } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";
import { getCase } from "@/lib/store";
import { RECEIVE_DOCS, STAGE_LABEL, docData, docsForMode } from "@/lib/workflow";

// The case data behind an issue, so the Issues & Problems popup can show what is needed to fix it: the case's details, the
// documents with their check status, and the Login PMSG result. Only what the popup shows is returned (not the whole case).
export async function GET(_request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  if (!issue || !issueVisible(await issueScope(me), issue)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  const row = issue.caseId ? await getCase(issue.caseId) : null;
  if (!row) return NextResponse.json({ case: null });

  const src = docData(row) ?? {};
  // Only the documents this case was asked for (by its payment mode) plus the terrace photo.
  const asked = new Set([...docsForMode(src.paymentMode).map(([key]) => key), "terracePhoto", ...(src.paymentMode === "Subsidy Cheque" ? ["paymentAgreement"] : [])]);
  const documents = RECEIVE_DOCS.filter(([key]) => asked.has(key)).map(([key, label]) => {
    const files = (key === "terracePhoto" ? src.terracePhotoFiles : key === "paymentAgreement" ? src.paymentAgreementFiles : src[key]?.files) ?? [];
    return {
      key, label,
      name: src[key]?.name ?? "",
      // the check is done at Document Verification (older cases kept it with the received documents)
      status: key === "terracePhoto" || key === "paymentAgreement" ? "" : row.steps?.nameCheck?.documentReviews?.[key] ?? src[key]?.reviewStatus ?? "",
      files: files.filter((f) => f?.url).map((f) => ({ url: f.url, name: f.name || label })),
    };
  });
  const login = row.steps?.login;
  return NextResponse.json({
    case: {
      id: row.id, customerName: row.customerName, bpScNumber: row.bpScNumber, stage: row.stage, stageLabel: STAGE_LABEL[row.stage] ?? row.stage,
      village: row.village, branch: row.branch, dealer: row.dealer, route: row.route, state: row.state, mobile: row.mobile,
      paymentMode: src.paymentMode || row.preferredPaymentMode || "",
    },
    received: src.receivedDate ? {
      receivedDate: src.receivedDate, receivedThrough: src.receivedThrough, systemType: src.systemType,
      correctionType: (row.steps?.nameCheck?.correctionType || src.correctionType) || "", correctionReason: (row.steps?.nameCheck?.correctionReason || src.correctionReason) || "", remark: src.remark || "",
    } : null,
    documents,
    login: login ? {
      loginCheck: login.loginCheck || "", applicationNo: login.applicationNo || "", holdCode: login.holdCode || "", holdReason: login.holdReason || "",
      retryDate: login.retryDate || "", remark: login.remark || "", status: login.status || "", submittedAt: login.submittedAt || "", submittedBy: login.submittedBy || "",
    } : null,
  });
}
