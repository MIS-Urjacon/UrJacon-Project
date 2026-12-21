import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readUsers } from "@/lib/users";
import { useDb } from "@/lib/pg";
import { assignIssue, getIssue, resolveIssue, setIssueCategory } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";

const text = (v, max) => String(v ?? "").trim().slice(0, max);
const sameName = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// { action: "assign", responsiblePerson, workingRemark }  Step 1: admin / management pick the responsible person.
// { action: "resolve", resolutionRemark }                  Step 2: that person (or admin / management) resolves.
export async function PUT(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  const current = await getIssue(id);
  const scope = await issueScope(me);
  if (!current || !issueVisible(scope, current)) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  const body = await request.json().catch(() => ({}));

  // assign / resolve may carry { category } (chosen in the popup, saved with the submit). Checked first, applied before the action
  // (a resolved issue can no longer be categorised).
  const sortsToo = (body.action === "assign" || body.action === "resolve") && typeof body.category === "string";
  if (sortsToo) {
    if (!["", "Major", "Minor"].includes(body.category)) return NextResponse.json({ error: "Category must be Major or Minor" }, { status: 400 });
    if (!scope.canAssign && !sameName(me.name, current.responsiblePerson)) {
      return NextResponse.json({ error: "Only the person handling the issue can set its category" }, { status: 403 });
    }
  }
  const sortNow = async () => { if (sortsToo && body.category !== (current.category ?? "")) await setIssueCategory(id, body.category); };

  if (body.action === "assign") {
    if (!scope.canAssign) return NextResponse.json({ error: "Only admin, management or the page's default assignee can assign the responsible person" }, { status: 403 });
    if (current.step !== "assign") return NextResponse.json({ error: "A responsible person is already assigned" }, { status: 409 });
    const responsiblePerson = text(body.responsiblePerson, 120);
    if (!responsiblePerson) return NextResponse.json({ error: "Select the Responsible Person" }, { status: 400 });
    const person = (await readUsers()).find((u) => u.active && sameName(u.name, responsiblePerson));
    if (!person) return NextResponse.json({ error: "Select an active employee as the Responsible Person" }, { status: 400 });
    await sortNow();
    const saved = await assignIssue(id, { responsiblePerson: person.name, workingRemark: text(body.workingRemark, 2000) }, me);
    if (!saved) return NextResponse.json({ error: "A responsible person is already assigned" }, { status: 409 });
    return NextResponse.json(saved);
  }

  // { action: "category", category: "Major" | "Minor" | "" }  The handler (admin / management / default assignee / responsible person) sorts the issue.
  if (body.action === "category") {
    if (!scope.canAssign && !sameName(me.name, current.responsiblePerson)) {
      return NextResponse.json({ error: "Only the person handling the issue can set its category" }, { status: 403 });
    }
    const out = await setIssueCategory(id, text(body.category, 10));
    return out.error ? NextResponse.json({ error: out.error }, { status: 400 }) : NextResponse.json(out.issue);
  }

  if (body.action === "resolve") {
    if (current.step === "assign") return NextResponse.json({ error: "Assign the responsible person first" }, { status: 409 });
    if (current.step === "done") return NextResponse.json({ error: "This issue is already resolved" }, { status: 409 });
    if (!scope.canAssign && !sameName(me.name, current.responsiblePerson)) {
      return NextResponse.json({ error: "Only the responsible person (or admin / management / the default assignee) can resolve this issue" }, { status: 403 });
    }
    const resolutionRemark = text(body.resolutionRemark, 2000);
    if (!resolutionRemark) return NextResponse.json({ error: "Write the resolution remark" }, { status: 400 });
    await sortNow();
    const saved = await resolveIssue(id, { resolutionRemark }, me);
    if (!saved) return NextResponse.json({ error: "This issue is already resolved" }, { status: 409 });
    return NextResponse.json(saved);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
