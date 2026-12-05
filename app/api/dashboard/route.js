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
import { readTatConfig } from "@/lib/tatConfig";
import { summarizeDashboard } from "@/lib/dashboardSummary";

// What the Dashboard shows, for the signed-in user: the COUNTS (plus the top priority rows and the recent activity),
// worked out here from a small slice of each visible lead and case. The slice itself never leaves the server, so the
// answer is a few KB instead of one record per lead and case.
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const defaults = await readAssigneeDefaults(await readUsers());
  let slice;
  if (useDb) {
    slice = await queryDashboard(me, defaults);
  } else {
    const [leads, cases] = await Promise.all([readLeads(), readCases()]);
    const visible = cases.filter((row) => canSee(me, row, defaults));
    slice = {
      leads: leads.filter((lead) => canSee(me, lead, defaults)).map(slimLead),
      cases: visible.map(slimCase),
      caseActivity: newestActivity(visible.flatMap(caseActivity)),
    };
  }
  return NextResponse.json(summarizeDashboard(slice.leads, slice.cases, slice.caseActivity, Date.now(), await readTatConfig()));
}
