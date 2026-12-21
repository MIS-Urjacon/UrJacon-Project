import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { hasFullDataAccess } from "@/lib/access";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { caseTimeline, searchCases } from "@/lib/caseTimeline";

// Case Timeline page (read-only).
//   GET ?q=      -> { rows: [case summary] }  (search by customer, BP SC Number, mobile, case ID; only cases the user can see)
//   GET ?case=ID -> { case, steps, events }   (the case page + its journey, newest first)
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Case Timeline needs the database (set APP_DATABASE_URL in .env)" }, { status: 503 });
  const params = new URL(request.url).searchParams;
  const users = (await readUsers()).filter((u) => u.active);
  const defaults = await readAssigneeDefaults(users);
  const id = (params.get("case") || "").trim().slice(0, 40);
  if (id) {
    const out = await caseTimeline(user, defaults, id);
    return out.error ? NextResponse.json({ error: out.error }, { status: out.status }) : NextResponse.json(out);
  }
  const q = (params.get("q") || "").trim().slice(0, 80);
  return NextResponse.json({ rows: await searchCases(user, defaults, q, hasFullDataAccess(user)) });
}
