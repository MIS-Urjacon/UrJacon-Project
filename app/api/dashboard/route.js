import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canSee } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { readLeads } from "@/lib/leads";
import { readCases } from "@/lib/store";
import { useDb } from "@/lib/pg";
import { queryDashboard } from "@/lib/pipelineQueries";
import { caseActivity, newestActivity, slimCase, slimLead } from "@/lib/dashboardData";

// What the Dashboard counts, for the signed-in user: a small slice of each visible lead and case (not the full
// records that /api/leads and /api/cases return).
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const defaults = await readAssigneeDefaults(await readUsers());
  if (useDb) return NextResponse.json(await queryDashboard(me, defaults));
  const [leads, cases] = await Promise.all([readLeads(), readCases()]);
  const visible = cases.filter((row) => canSee(me, row, defaults));
  return NextResponse.json({
    leads: leads.filter((lead) => canSee(me, lead, defaults)).map(slimLead),
    cases: visible.map(slimCase),
    caseActivity: newestActivity(visible.flatMap(caseActivity)),
  });
}
