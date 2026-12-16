import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { getIssue, rejectIssue } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";

// POST { reason }: reject (close) this issue with a reason; it moves to History. Admin, management and the page's default assignee only.
export async function POST(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  const scope = await issueScope(me);
  if (!issue || !issueVisible(scope, issue)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  if (!scope.canAssign) return NextResponse.json({ error: "Only admin, management or the page's default assignee can reject an issue" }, { status: 403 });
  if (issue.issueType === "Revert") return NextResponse.json({ error: "A Revert closes by itself when the case reaches the page" }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason ?? "").trim().slice(0, 1000);
  if (!reason) return NextResponse.json({ error: "Write the reason for rejecting the issue" }, { status: 400 });
  const saved = await rejectIssue(id, reason, me);
  if (!saved) return NextResponse.json({ error: "This issue is already closed" }, { status: 409 });
  return NextResponse.json(saved);
}
