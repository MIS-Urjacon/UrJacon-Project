import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { getIssue } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";
import { rejectDeal } from "@/lib/lostDeals";

// POST { reason }: reject the deal of the case behind this issue. It moves to Lost Deals. Admin, management and the page's default assignee only.
export async function POST(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  const scope = await issueScope(me);
  if (!issue || !issueVisible(scope, issue)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  if (!scope.canAssign) return NextResponse.json({ error: "Only admin, management or the page's default assignee can reject a deal" }, { status: 403 });
  if (!issue.caseId) return NextResponse.json({ error: "This issue has no case in the system, so there is no deal to reject" }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason ?? "").trim().slice(0, 1000);
  if (!reason) return NextResponse.json({ error: "Write the reason for rejecting the deal" }, { status: 400 });
  const result = await rejectDeal(issue.caseId, reason, me);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json(result);
}
