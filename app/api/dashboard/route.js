import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canSee } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readLeads } from "@/lib/leads";
import { readCases } from "@/lib/store";
import { useDb } from "@/lib/pg";
import { queryDashboard } from "@/lib/pipelineQueries";
import { slimCase, slimLead } from "@/lib/dashboardData";
import { readTatConfig } from "@/lib/tatConfig";
import { summarizeDashboard } from "@/lib/dashboardSummary";

// Build the signed-in user's counts, priority rows, balances and state workload from a small slice of visible records.
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const [defaults, tat] = await Promise.all([readAssigneeDefaults(), readTatConfig()]);
  let slice;
  if (useDb) {
    slice = await queryDashboard(me, defaults, tat);
  } else {
    const [leads, cases] = await Promise.all([readLeads(), readCases()]);
    const visible = cases.filter((row) => canSee(me, row, defaults));
    slice = {
      leads: leads.filter((lead) => canSee(me, lead, defaults)).map(slimLead),
      cases: visible.map(slimCase),
    };
  }
  return NextResponse.json(summarizeDashboard(slice.leads, slice.cases, Date.now(), tat));
}
