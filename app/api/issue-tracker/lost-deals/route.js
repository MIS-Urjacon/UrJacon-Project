import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { issueScope } from "@/lib/issueAccess";
import { listLostDeals } from "@/lib/lostDeals";
import { readTableQuery } from "@/lib/tablePagination";

// Lost Deals (Issues & Problems): rejected deals. Admin, management and the page's default assignee only.
export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  if (!(await issueScope(me)).canAssign) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { page, pageSize, query } = readTableQuery(request);
  return NextResponse.json(await listLostDeals({ q: query.slice(0, 80), page, pageSize }));
}
