import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { caseDocumentFiles, getIssue, replaceIssueDocuments } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";
import { FIX_DOCUMENTS } from "@/lib/fixDocuments";

async function load(params) {
  const me = await getSession();
  if (!me) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!useDb) return { res: NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 }) };
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  if (!issue || !issueVisible(await issueScope(me), issue)) return { res: NextResponse.json({ error: "Issue not found" }, { status: 404 }) };
  if (issue.issueType !== "Fix document" || !issue.caseId) return { res: NextResponse.json({ error: "This is not a Fix document issue" }, { status: 409 }) };
  return { me, issue };
}

// GET: every document of the issue's case with its files (the Update popup of a "Fix document" issue).
export async function GET(_request, { params }) {
  const { res, issue } = await load(params);
  if (res) return res;
  return NextResponse.json({ documents: (await caseDocumentFiles(issue.caseId)) ?? [] });
}

// POST { documents: { <key>: [{ url, name }] } }: replace the files of the given documents (removed and / or uploaded again).
// Whoever can see the issue can do it, while it is open. A document needs at least one file.
export async function POST(request, { params }) {
  const { res, me, issue } = await load(params);
  if (res) return res;
  if (issue.resolvedAt) return NextResponse.json({ error: "This issue is already closed" }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const documents = {};
  for (const [key, list] of Object.entries(body.documents ?? {})) {
    if (!FIX_DOCUMENTS[key]) continue;
    const files = (Array.isArray(list) ? list : [])
      .filter((f) => f && typeof f.url === "string" && f.url.startsWith("/api/files/"))
      .slice(0, 10)
      .map((f) => ({ url: f.url, name: String(f.name ?? "").slice(0, 200), ...(f.type ? { type: String(f.type).slice(0, 100) } : {}) }));
    if (files.length === 0) return NextResponse.json({ error: `${FIX_DOCUMENTS[key].label}: keep or upload at least one file` }, { status: 400 });
    documents[key] = files;
  }
  const result = await replaceIssueDocuments(issue, documents, me);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json({ issue: result.issue, documents: (await caseDocumentFiles(issue.caseId)) ?? [] });
}
