import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db, useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";

// Choices of the table filters that do not come from System Masters: employees (Assigned To), In / Not in portal (once a MIS is saved) and bank branches.
export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const staff = [...new Set((await readUsers()).filter((u) => u.active).map((u) => u.name.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (!useDb) return NextResponse.json({ staff, portal: [], bankBranches: [] });
  const sql = db();
  const [[{ n }], banks] = await Promise.all([
    sql`select count(*)::int n from login_mis`,
    sql`select distinct v from (
          select btrim(bank_branch) v from bank_file_ready union select btrim(extra ->> 'bankBranch') from file_submission
        ) b where coalesce(v, '') <> '' order by 1`,
  ]);
  return NextResponse.json({ staff, portal: n ? ["In portal", "Not in portal"] : [], bankBranches: banks.map((r) => r.v) });
}
