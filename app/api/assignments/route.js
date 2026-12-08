import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readAssignmentPage, readVisibleAssignments, readMineAssignments, markAssignmentsSeen } from "@/lib/assignments";
import { readTableQuery } from "@/lib/tablePagination";

// GET /api/assignments        -> the assignment log: admin / management see all, everyone else only theirs.
// GET /api/assignments?mine=1 -> only what was assigned to me (the bell), with the unread count.
// POST { action: "seen" }     -> mark my new assignments as read.
export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const query = readTableQuery(request);
  if (query.params.get("mine") === "1") return NextResponse.json(await readMineAssignments(me.id));
  return NextResponse.json(await (query.params.get("paginate") === "1" ? readAssignmentPage(me, query) : readVisibleAssignments(me)));
}

export async function POST(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (body.action !== "seen") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  await markAssignmentsSeen(me.id);
  return NextResponse.json({ ok: true });
}
