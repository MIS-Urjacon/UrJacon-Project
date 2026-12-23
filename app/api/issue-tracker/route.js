import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { findCase, issueFilterOptions, listIssues, reportIssue, suggestBp } from "@/lib/issueTracker";
import { TRACKER_TYPES } from "@/lib/issues";
import { issueScope, ISSUES_PAGE } from "@/lib/issueAccess";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { lostDealCount } from "@/lib/lostDeals";
import { TABLE_PAGE_SIZES, DEFAULT_PAGE_SIZE } from "@/lib/tablePagination";

const text = (v, max) => String(v ?? "").trim().slice(0, max);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? "") && !Number.isNaN(Date.parse(v)) ? v : "");
const NEED_DB = { error: "Issues & Problems needs the database (set the database variables in .env)" };

// Issues & Problems list (any signed-in user; the page is common like Reports).
//   ?tab=pending|history&page=&pageSize=&q=   -> { rows, total, page, pages, counts, filterOptions }
//     filters: category, type, responsiblePerson, reportedBy, branch, dealer, reportedFrom, reportedTo (yyyy-mm-dd)
//   ?suggest=<digits>                         -> up to 8 BP SC suggestions (cases, then imported consumer data)
//   ?bp=<BP SC Number>                        -> the case behind it (or null), for the report form
export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json(NEED_DB, { status: 503 });
  const params = new URL(request.url).searchParams;
  if (params.get("suggest") != null) {
    const q = text(params.get("suggest"), 40).replace(/\D/g, "");
    return NextResponse.json(q.length < 3 ? [] : await suggestBp(q));
  }
  if (params.get("bp") != null) return NextResponse.json(await findCase(text(params.get("bp"), 40)));
  const pageSize = TABLE_PAGE_SIZES.includes(Number(params.get("pageSize"))) ? Number(params.get("pageSize")) : DEFAULT_PAGE_SIZE;
  const scope = await issueScope(me);
  // The page's default assignee(s): shown in Assigned To while nobody is assigned as the responsible person.
  const users = await readUsers();
  const defaultAssignees = ((await readAssigneeDefaults(users))[ISSUES_PAGE] ?? []).map((id) => users.find((u) => u.id === id)?.name).filter(Boolean).join(", ");
  return NextResponse.json({
    ...(await listIssues({
      tab: params.get("tab") === "history" ? "history" : "pending",
      q: text(params.get("q"), 80).toLowerCase(),
      page: Number(params.get("page")) || 1,
      pageSize,
      scope,
      category: text(params.get("category"), 10),
      filters: {
        type: text(params.get("type"), 30),
        responsiblePerson: text(params.get("responsiblePerson"), 120),
        reportedBy: text(params.get("reportedBy"), 120),
        branch: text(params.get("branch"), 100),
        dealer: text(params.get("dealer"), 100),
        reportedFrom: day(params.get("reportedFrom")),
        reportedTo: day(params.get("reportedTo")),
      },
    })),
    filterOptions: await issueFilterOptions(scope),
    defaultAssignees,
    lostDeals: scope.canAssign ? await lostDealCount() : 0, // the Lost Deals tab
    canAssign: scope.canAssign, // admin, management and the page's default assignee assign the responsible person
  });
}

// Report an issue. The reporter is the signed-in user, the date is now (never typed).
export async function POST(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json(NEED_DB, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const bpScNumber = text(body.bpScNumber, 40).replace(/\.0$/, "");
  const issue = text(body.issue, 2000);
  if (!bpScNumber) return NextResponse.json({ error: "Enter the BP SC Number" }, { status: 400 });
  if (!/^\d{6,15}$/.test(bpScNumber)) return NextResponse.json({ error: "BP SC Number must be digits only" }, { status: 400 });
  if (!issue) return NextResponse.json({ error: "Describe the issue" }, { status: 400 });
  const files = (Array.isArray(body.files) ? body.files : [])
    .filter((f) => f && typeof f.url === "string" && f.url.startsWith("/api/files/"))
    .slice(0, 5)
    .map((f) => ({ url: f.url, name: text(f.name, 200) }));
  // Issue Type "Fix deal": needs the case (its documents and details are corrected from the Update popup).
  if (body.issueType === "Fix deal" && !(await findCase(bpScNumber))) return NextResponse.json({ error: "No case found for this BP SC Number, so there is no deal to fix" }, { status: 400 });
  const created = await reportIssue({
    bpScNumber,
    customerName: text(body.customerName, 200),
    issue,
    remarks: text(body.remarks, 2000),
    bank: text(body.bank, 100),
    branch: text(body.branch, 100),
    dealer: text(body.dealer, 100),
    files,
    issueType: TRACKER_TYPES.includes(body.issueType) ? body.issueType : "",
  }, me);
  if (created.duplicate) return NextResponse.json({ error: `This issue is already open (P-${String(created.duplicate).padStart(4, "0")})` }, { status: 409 });
  return NextResponse.json(created, { status: 201 });
}
