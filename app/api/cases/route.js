import { NextResponse } from "next/server";
import { readCases } from "@/lib/store";
import { getSession } from "@/lib/session";
import { canSee, withAssignees } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { surveyOpen, referenceOpen, tariffOpen } from "@/lib/workflow";
import { applyTableQuery, paginatedTable, readTableQuery, requestedFilterFields, tableFilterOptions } from "@/lib/tablePagination";
import { useDb } from "@/lib/pg";
import { loginMisCaseSummary, queryCasePage, queryLoginMisCases } from "@/lib/pipelineQueries";
import { canAccessPage } from "@/lib/access";

const FILTER_FIELDS = {
  bp: (row) => row.bpScNumber,
  customer: (row) => row.customerName,
  state: (row) => row.state,
};

export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const users = await readUsers();
  const defaults = await readAssigneeDefaults(users);
  const query = readTableQuery(request);
  if (query.params.get("view") === "login-mis") {
    if (!canAccessPage(me, "login-pmsg")) return NextResponse.json({ error: "No access to Login PMSG" }, { status: 403 });
    const matches = useDb
      ? await queryLoginMisCases(me, defaults)
      : (await readCases()).filter((row) => canSee(me, row, defaults)).map(loginMisCaseSummary);
    return NextResponse.json(matches, { headers: { "Cache-Control": "private, no-store" } });
  }
  if (useDb && query.params.get("paginate") === "1") {
    return NextResponse.json(await queryCasePage(query, me, users, defaults));
  }
  const rows = (await readCases()).filter((row) => canSee(me, row, defaults)).map((row) => withAssignees(row, users, defaults));
  if (query.params.get("paginate") !== "1") return NextResponse.json(rows);

  const step = query.params.get("step") || "";
  const tab = query.params.get("tab") || "pending";
  const issueTabs = query.params.get("issueTabs") === "1";
  const issuesInPending = query.params.get("issueTabs") === "pending"; // no Issue data tab: such a case stays in Pending, out of History
  const waiting = rows.filter((row) => step === "siteSurvey" ? surveyOpen(row) : step === "makeReference" ? referenceOpen(row) : step === "tariffCheck" ? row.stage === step || tariffOpen(row) : row.stage === step);
  const pending = issueTabs ? waiting.filter((row) => !row.issue?.open) : waiting;
  const issues = issueTabs ? waiting.filter((row) => row.issue?.open) : [];
  const history = rows.filter((row) => (row.steps?.[step]?.status === "done" || (step === "login" && row.steps?.login?.status === "hold" && row.stage !== "login")) && !((issueTabs || issuesInPending) && row.stage === step && row.issue?.open));
  const scoped = tab === "history" ? history : tab === "issues" ? issues : pending;
  const filtered = applyTableQuery(scoped, query.params, query.query, FILTER_FIELDS).sort((a, b) => {
    const left = tab === "history" ? (a.steps?.[step]?.submittedAt || "") : (a.schedule?.[step]?.timestamp || a.timestamp || "");
    const right = tab === "history" ? (b.steps?.[step]?.submittedAt || "") : (b.schedule?.[step]?.timestamp || b.timestamp || "");
    return right.localeCompare(left);
  });
  if (query.optionsOnly) {
    return NextResponse.json({ filterOptions: tableFilterOptions(filtered.slice(0, query.pageSize), requestedFilterFields(query.params, FILTER_FIELDS)) });
  }
  return NextResponse.json(paginatedTable(filtered, {
    ...query,
    counts: { pending: pending.length, issues: issues.length, history: history.length },
    filterFields: FILTER_FIELDS,
  }));
}

export async function POST(request) {
  await request.json().catch(() => null);
  return NextResponse.json(
    { error: "Create and confirm a lead before starting a case" },
    { status: 400 }
  );
}
