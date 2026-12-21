import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { caseDealDetails, fixDealDetails, getIssue } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";

async function load(params) {
  const me = await getSession();
  if (!me) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!useDb) return { res: NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 }) };
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  if (!issue || !issueVisible(await issueScope(me), issue)) return { res: NextResponse.json({ error: "Issue not found" }, { status: 404 }) };
  if (issue.issueType !== "Fix deal" || !issue.caseId) return { res: NextResponse.json({ error: "This is not a Fix deal issue" }, { status: 409 }) };
  return { me, issue };
}

// Fix deal: GET the correctable details of the issue's case; POST { customerName, mobile, village, address, bpScNumber } saves the changed ones
// on the case (the case does not move). Whoever can see the issue can do it while it is open.
export async function GET(_request, { params }) {
  const { res, issue } = await load(params);
  if (res) return res;
  return NextResponse.json({ details: await caseDealDetails(issue.caseId) });
}

export async function POST(request, { params }) {
  const { res, me, issue } = await load(params);
  if (res) return res;
  if (issue.resolvedAt) return NextResponse.json({ error: "This issue is already closed" }, { status: 409 });
  const out = await fixDealDetails(issue, await request.json().catch(() => ({})), me);
  return out.error ? NextResponse.json({ error: out.error }, { status: 400 }) : NextResponse.json(out);
}
