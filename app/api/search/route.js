import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { globalSearch } from "@/lib/globalSearch";

// Top-bar universal search. GET ?q=  -> { q, cases: { total, more, rows }, leads: { total, more, rows } }  (see lib/globalSearch.js)
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Search needs the database (set APP_DATABASE_URL in .env)" }, { status: 503 });
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ q, cases: { total: 0, more: false, rows: [] }, leads: { total: 0, more: false, rows: [] } });
  const users = (await readUsers()).filter((u) => u.active);
  return NextResponse.json(await globalSearch(user, await readAssigneeDefaults(users), q));
}
