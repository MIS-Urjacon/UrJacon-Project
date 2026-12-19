import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { getIssue, replaceIssueDocument } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";

// POST { files: [{ url, name }] }: upload the document of a "Fix document" issue again. Whoever can see the issue can do it.
export async function POST(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  if (!issue || !issueVisible(await issueScope(me), issue)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  if (issue.issueType !== "Fix document" || !issue.caseId) return NextResponse.json({ error: "This is not a Fix document issue" }, { status: 409 });
  if (issue.resolvedAt) return NextResponse.json({ error: "This issue is already closed" }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const files = (Array.isArray(body.files) ? body.files : [])
    .filter((f) => f && typeof f.url === "string" && f.url.startsWith("/api/files/"))
    .slice(0, 10)
    .map((f) => ({ url: f.url, name: String(f.name ?? "").slice(0, 200), ...(f.type ? { type: String(f.type).slice(0, 100) } : {}) }));
  if (files.length === 0) return NextResponse.json({ error: "Upload the document first" }, { status: 400 });
  const result = await replaceIssueDocument(issue, files, me);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json(result.issue);
}
