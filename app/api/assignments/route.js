import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readVisibleAssignments, readMineAssignments, markAssignmentsSeen } from "@/lib/assignments";
import { applyTableQuery, paginatedTable, readTableQuery } from "@/lib/tablePagination";

const FILTER_FIELDS = {
  bp: (row) => row.bpScNumber,
  customer: (row) => row.customerName,
};

// GET /api/assignments        -> the assignment log: admin / management see all, everyone else only theirs.
// GET /api/assignments?mine=1 -> only what was assigned to me (the bell), with the unread count.
// POST { action: "seen" }     -> mark my new assignments as read.
export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const mine = new URL(request.url).searchParams.get("mine") === "1";
  if (mine) return NextResponse.json(await readMineAssignments(me.id));
  const { available, unseen, all, rows } = await readVisibleAssignments(me);
  const query = readTableQuery(request);
  if (query.params.get("paginate") !== "1") return NextResponse.json({ available, unseen, all, rows });
  const tab = query.params.get("tab") || "active";
  const active = rows.filter((row) => row.status === "Active");
  const history = rows.filter((row) => row.status !== "Active");
  const scoped = tab === "history" ? history : active;
  const filtered = applyTableQuery(scoped, query.params, query.query, FILTER_FIELDS);
  return NextResponse.json(paginatedTable(filtered, {
    ...query,
    counts: { active: active.length, history: history.length },
    filterFields: FILTER_FIELDS,
    extra: { available, unseen, all },
  }));
}

export async function POST(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (body.action !== "seen") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  await markAssignmentsSeen(me.id);
  return NextResponse.json({ ok: true });
}
