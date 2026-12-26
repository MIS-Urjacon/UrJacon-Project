import { NextResponse } from "next/server";
import {
  cleanLeadInput,
  createLead,
  findOpenLeadByMobile,
  readLeads,
  validateLead,
} from "@/lib/leads";
import { getSession, requireLeadWriter } from "@/lib/session";
import { canSee, withAssignees } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { applyTableQuery, paginatedTable, readTableQuery, requestedFilterFields, tableFilterOptions } from "@/lib/tablePagination";
import { useDb } from "@/lib/pg";
import { FOLLOW_UP_PAGES, LEAD_STAGES, followUpPageOf } from "@/lib/leadConstants";
import { queryLeadPage } from "@/lib/pipelineQueries";

const FILTER_FIELDS = {
  bp: (row) => row.bpScNumber,
  customer: (row) => row.customerName,
  source: (row) => row.source,
  brand: (row) => row.brand,
  branch: (row) => row.branch,
};

const leadScope = (rows, view, tab) => {
  if (view === "leads") return rows.filter((row) => row.status === tab && (tab !== "open" || row.leadStage === "new"));
  if (view === "call-tracker" || FOLLOW_UP_PAGES[view]) return rows.filter((row) => row.status === "open" && LEAD_STAGES.includes(row.leadStage) && followUpPageOf(row) === view);
  if (view === "quotation" && tab === "history") return rows.filter((row) => Boolean(row.quotationStatus && row.quotationCreatedAt));
  if (view === "quotation") return rows.filter((row) => row.status === "open" && row.quotationStatus !== "sent" && Boolean(row.bpScNumber));
  return rows;
};

export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const users = await readUsers();
  const defaults = await readAssigneeDefaults(users);
  const query = readTableQuery(request);
  if (useDb && query.params.get("paginate") === "1") {
    return NextResponse.json(await queryLeadPage(query, me, users, defaults));
  }
  const rows = (await readLeads()).filter((lead) => canSee(me, lead, defaults)).map((lead) => withAssignees(lead, users, defaults));
  if (query.params.get("paginate") !== "1") return NextResponse.json(rows);

  const view = query.params.get("view") || "leads";
  const tab = query.params.get("tab") || (view === "leads" ? "open" : "pending");
  const scoped = leadScope(rows, view, tab);
  const filtered = applyTableQuery(scoped, query.params, query.query, FILTER_FIELDS).sort((a, b) => {
    const left = tab === "history" ? (a.quotationCreatedAt || a.quotationSentAt || a.updatedAt || a.timestamp || "") : (a.updatedAt || a.timestamp || "");
    const right = tab === "history" ? (b.quotationCreatedAt || b.quotationSentAt || b.updatedAt || b.timestamp || "") : (b.updatedAt || b.timestamp || "");
    return right.localeCompare(left);
  });
  if (query.optionsOnly) {
    return NextResponse.json({ filterOptions: tableFilterOptions(filtered.slice(0, query.pageSize), requestedFilterFields(query.params, FILTER_FIELDS)) });
  }
  const counts = view === "leads"
    ? Object.fromEntries(["open", "converted", "lost"].map((key) => [key, leadScope(rows, view, key).length]))
    : view === "quotation"
    ? { pending: leadScope(rows, view, "pending").length, history: leadScope(rows, view, "history").length }
    : { pending: leadScope(rows, view, "pending").length };
  return NextResponse.json(paginatedTable(filtered, {
    ...query,
    counts,
    filterFields: FILTER_FIELDS,
  }));
}

export async function POST(request) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const input = cleanLeadInput(await request.json());
  const error = validateLead(input) || (input.village ? "" : "Village is required"); // BP SC Number is optional: it is entered at Document Receive when not known yet
  if (error) return NextResponse.json({ error }, { status: 400 });

  const duplicate = await findOpenLeadByMobile(input.mobile);
  if (duplicate) {
    return NextResponse.json(
      { error: `An open lead with this mobile number already exists (${duplicate.id})` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const user = await getSession();
  const record = {
    timestamp: now,
    updatedAt: now,
    status: "open",
    lostReason: "",
    convertedCaseId: null,
    createdBy: user?.name ?? "Unknown",
    updatedBy: user?.name ?? "Unknown",
    followUps: [],
    ...input,
    // Never trust a client-entered staff name. Lead ownership comes from the session.
    agent: user?.name ?? "Unknown",
  };
  try {
    await createLead(record);
  } catch (e) {
    console.error("saveLead failed:", e);
    return NextResponse.json(
      { error: "Could not save the lead. Please check the database settings and try again." },
      { status: 500 }
    );
  }
  return NextResponse.json(record, { status: 201 });
}
