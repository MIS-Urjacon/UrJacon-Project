import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAssign } from "@/lib/assign";
import { dashboardTabs, queryDealsTab, queryLeadsTab } from "@/lib/dashboardTeam";
import { periodRange } from "@/lib/dashboardPeriod";
import { queryCallsTab } from "@/lib/dashboardCalls";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { useDb } from "@/lib/pg";
import { readTatConfig } from "@/lib/tatConfig";
import { readUsers } from "@/lib/users";

// GET /api/dashboard/team?tab=deals|leads|runo&period=today|7d|30d|month : one tab of the Dashboard.
export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "The team numbers need the database." }, { status: 501 });
  const params = new URL(request.url).searchParams;
  const tabs = dashboardTabs(me);
  const asked = ["leads", "runo"].includes(params.get("tab")) ? params.get("tab") : "deals";
  const tab = tabs[asked] ? asked : asked === "deals" ? "leads" : "deals";
  const range = periodRange(params.get("period"));
  const [users, tat] = await Promise.all([readUsers(), readTatConfig()]);
  const defaults = await readAssigneeDefaults(users);
  const data = tab === "runo"
    ? await queryCallsTab(me, users, range)
    : tab === "leads"
    ? await queryLeadsTab(me, users, defaults, range)
    : await queryDealsTab(me, users, defaults, tat, range);
  return NextResponse.json({ tab, tabs, everyone: canAssign(me), period: { key: range.key, label: range.label, chartLabel: range.chartLabel }, ...data });
}
