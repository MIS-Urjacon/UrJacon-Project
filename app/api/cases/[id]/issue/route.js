import { NextResponse } from "next/server";
import { getCase } from "@/lib/store";
import { ALL_STEPS, STAGE_LABEL, surveyOpen, tariffOpen } from "@/lib/workflow";
import { ISSUE_TYPES, issueFilePattern } from "@/lib/issues";
import { getSession } from "@/lib/session";
import { canSubmitStep } from "@/lib/access";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { useDb } from "@/lib/pg";
import { linkCaseIssue } from "@/lib/issueTracker";

// Report an issue from the case's current step (owner decision, 2026-12-24). The case does NOT move and nothing on it changes:
// it stays in that page's Pending list (coloured) and the report is a "Page issue" in Issues & Problems, closed there.
export async function POST(request, { params }) {
  const { id } = await params;
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const row = await getCase(id);
  if (!row || !(await canSeeRecord(me, row))) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  if (!useDb) return NextResponse.json({ error: "Reporting an issue needs the database" }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  // Survey List and Tariff Code Check can run beside the case's own page: a report made there belongs to that page.
  const beside = (body.step === "siteSurvey" && surveyOpen(row)) || (body.step === "tariffCheck" && tariffOpen(row));
  const from = beside ? body.step : row.stage;
  // Any page of the pipeline (the case does not move, so Document Receive / Verification are fine too); not Completed or Lost Deals.
  if (!ALL_STEPS.includes(from)) {
    return NextResponse.json({ error: "An issue cannot be reported for a completed or lost case" }, { status: 409 });
  }
  if (!canSubmitStep(me, from)) {
    return NextResponse.json({ error: "Your role cannot report an issue on this step" }, { status: 403 });
  }

  const type = (body.type ?? "").toString();
  const description = (body.description ?? "").toString().trim().slice(0, 1000);
  if (!ISSUE_TYPES.includes(type)) return NextResponse.json({ error: "Select the issue type" }, { status: 400 });
  if (!description) return NextResponse.json({ error: "Describe the issue" }, { status: 400 });
  const files = (Array.isArray(body.files) ? body.files : [])
    .filter((f) => f && typeof f.url === "string" && issueFilePattern.test(f.url))
    .slice(0, 3)
    .map((f) => ({ url: f.url, name: (f.name ?? "Attachment").toString().slice(0, 120) }));

  const issue = {
    fromStep: from,
    fromLabel: STAGE_LABEL[from] ?? from,
    type,
    description,
    files,
    reportedAt: new Date().toISOString(),
    reportedBy: me.name ?? "Unknown",
  };
  const saved = await linkCaseIssue(row, issue, me, { stays: true });
  if (saved.duplicate) return NextResponse.json({ error: "This issue is already open for this case on this page" }, { status: 409 });
  if (!saved.ok) return NextResponse.json({ error: "Could not report the issue. Please try again." }, { status: 500 });
  return NextResponse.json(row);
}
