import { db } from "@/lib/pg";
import { canAccessPage } from "@/lib/access";
import { canAssign, canSee, pagesOf } from "@/lib/assign";
import { sqlReadCases, sqlReadLeads } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";
import { STAGE_LABEL } from "@/lib/workflow";
import { STEPS } from "@/lib/steps";
import { followUpPageOf } from "@/lib/leadConstants";

// Universal search of the top bar: customer name, BP SC Number, mobile, case / lead ID. Read-only.
// Result = the customers that match and the page(s) each one is on right now (a case can be on more than one page: Survey List,
// Make Reference and Tariff Check run beside the case's own page). Visibility follows the usual rule: admin / PC / management see all,
// everyone else only the work they can see (`canSee`).
const SHOWN = 15;   // rows returned
const SCAN = 60;    // rows read to apply the visibility rule for a user without full access
const TITLE = Object.fromEntries(STEPS.map((s) => [s.slug, s.title]));
const like = (word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

function pageLinks(user, record, query) {
  // A lead's Lead Tracker entry is on Call Back Later / Visit Required when that was its last response.
  const slugs = pagesOf(record).map((slug) => (slug === "call-tracker" && record.id.startsWith("L-") ? followUpPageOf(record) : slug));
  return slugs.map((slug) => ({
    slug,
    title: TITLE[slug] ?? slug,
    href: `/${slug}?q=${encodeURIComponent(query)}`,
  })).filter((p) => canAssign(user) || canAccessPage(user, p.slug)); // only pages the user can open
}

export async function globalSearch(user, defaults, q) {
  const sql = db();
  const words = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!words.length) return { q: "", cases: { total: 0, more: false, rows: [] }, leads: { total: 0, more: false, rows: [] } };
  const full = canAssign(user);
  const caseSearch = words.map((w) => sql`and (customer_name ilike ${like(w)} or coalesce(bp_sc_number, '') ilike ${like(w)}
    or coalesce(mobile, '') ilike ${like(w)} or id ilike ${like(w)})`);
  const leadSearch = words.map((w) => sql`and (customer_name ilike ${like(w)} or coalesce(bp_sc_number, '') ilike ${like(w)}
    or coalesce(mobile, '') ilike ${like(w)} or id ilike ${like(w)})`);

  const [caseIds, leadIds, caseCount, leadCount] = await Promise.all([
    sql`select id from cases where true ${caseSearch} order by timestamp desc, id desc limit ${full ? SHOWN : SCAN}`,
    sql`select id from leads where status = 'open' ${leadSearch} order by id desc limit ${full ? SHOWN : SCAN}`,
    full ? sql`select count(*)::int n from cases where true ${caseSearch}` : Promise.resolve([{ n: 0 }]),
    full ? sql`select count(*)::int n from leads where status = 'open' ${leadSearch}` : Promise.resolve([{ n: 0 }]),
  ]);
  const [cases, leads] = await Promise.all([
    caseIds.length ? sqlReadCases(caseIds.map((r) => r.id)) : [],
    leadIds.length ? sqlReadLeads(leadIds.map((r) => r.id)) : [],
  ]);
  const order = (ids) => new Map(ids.map((r, i) => [r.id, i]));
  const caseOrder = order(caseIds);
  const leadOrder = order(leadIds);
  const seenCases = cases.map(normalizeCase).filter((row) => canSee(user, row, defaults))
    .sort((a, b) => caseOrder.get(a.id) - caseOrder.get(b.id));
  const seenLeads = leads.filter((row) => canSee(user, row, defaults))
    .sort((a, b) => leadOrder.get(a.id) - leadOrder.get(b.id));

  const caseRow = (row) => {
    const key = row.bpScNumber || row.id;
    const pages = pageLinks(user, row, key);
    return {
      type: "case", id: row.id, customerName: row.customerName, bpScNumber: row.bpScNumber ?? "", mobile: row.mobile ?? "",
      village: row.village ?? "", state: row.state ?? "", stageLabel: STAGE_LABEL[row.stage] ?? row.stage, pages,
    };
  };
  const leadRow = (row) => ({
    type: "lead", id: row.id, customerName: row.customerName, bpScNumber: row.bpScNumber ?? "", mobile: row.mobile ?? "",
    village: row.village ?? "", state: row.state ?? "", stageLabel: "Lead", pages: pageLinks(user, row, row.mobile || row.id),
  });
  // A user without full access sees a customer only when it is on at least one page the user can open (and is theirs to see);
  // otherwise it is left out, and so is its count.
  const caseRows = seenCases.map(caseRow).filter((r) => full || r.pages.length);
  const leadRows = seenLeads.map(leadRow).filter((r) => full || r.pages.length);
  return {
    q: words.join(" "),
    cases: { total: full ? caseCount[0].n : caseRows.length, more: full ? caseCount[0].n > SHOWN : caseIds.length >= SCAN, rows: caseRows.slice(0, SHOWN) },
    leads: { total: full ? leadCount[0].n : leadRows.length, more: full ? leadCount[0].n > SHOWN : leadIds.length >= SCAN, rows: leadRows.slice(0, SHOWN) },
  };
}
