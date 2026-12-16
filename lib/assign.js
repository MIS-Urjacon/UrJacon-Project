// Work assignment.
//  - Unassigned: work with no explicit or default assignee is seen by admin / management only (see canSee).
//    A user sees only work on their pages that is assigned to them.
//  - Explicit: admin / management can assign work to one or several employees. Only those
//    employees (plus admin and management) see it. When the work moves to its next step the
//    explicit assignment is cleared and the automatic rule applies again.
//  - Default assignees (Settings > Assignees): each page can have default employees. Work with no
//    explicit assignee that is on such a page belongs to them, however it got there (new work, next
//    step, or coming back from an issue). Pages with no default keep the automatic rule above.
//  - Admin and management always see everything.
import { STEP_PAGE, canAccessPage, hasFullDataAccess } from "@/lib/access";
import { surveyOpen, referenceOpen, tariffOpen, tariffParallel } from "@/lib/workflow";

export const canAssign = (user) => hasFullDataAccess(user);

// Admin / management retain their existing global assignment access. A page's own
// assignees may also delegate work on that page (or revoke it back to automatic).
export function canManagePageAssignment(user, slug, defaults) {
  if (canAssign(user)) return true;
  if (!user?.id || !slug) return false;
  if (!defaults) return user.assignmentPages?.includes(slug) ?? false;
  const ids = defaults[slug] ?? [];
  return ids.length ? ids.includes(user.id) : canAccessPage(user, slug);
}

// Explicit assignee ids (older records hold a single `assignedTo`).
export const assigneeIds = (record) =>
  Array.isArray(record?.assignedToIds) && record.assignedToIds.length
    ? record.assignedToIds
    : record?.assignedTo
    ? [record.assignedTo]
    : [];

export const surveyAssigneeIds = (record) =>
  Array.isArray(record?.surveyAssignedToIds) && record.surveyAssignedToIds.length
    ? record.surveyAssignedToIds
    : record?.surveyAssignedTo
    ? [record.surveyAssignedTo]
    : [];

// Tariff Check beside Final 30% has its own assignment (the case's own page keeps its assignee): tariffAssignedTo / tariffAssignedToIds.
export const tariffAssigneeIds = (record) =>
  Array.isArray(record?.tariffAssignedToIds) && record.tariffAssignedToIds.length
    ? record.tariffAssignedToIds
    : record?.tariffAssignedTo
    ? [record.tariffAssignedTo]
    : [];

// True for a case whose Tariff Check runs beside its stage (tariffParallel) and is not the stage itself.
export const tariffBesideStage = (record) =>
  !record?.id?.startsWith("L-") && tariffParallel(record) && record?.stage !== "tariffCheck";

export const assigneeIdsForPage = (record, slug) =>
  slug === "site-survey" ? surveyAssigneeIds(record)
  : slug === "tariff-code-check" && tariffBesideStage(record) ? tariffAssigneeIds(record)
  : assigneeIds(record);

// assignedVia: "visit" marks a temporary assignment made automatically by Lead Tracker > Visit required > Visit By.
export const NO_ASSIGNMENT = { assignedTo: "", assignedToName: "", assignedToIds: [], assignedBy: "", assignedAt: "", assignedVia: "" };

const LEAD_PAGES = ["leads", "call-tracker", "quotation"];

// The page (slug) a lead / case is currently on.
export function pageOf(record) {
  if (record?.id?.startsWith("L-")) {
    if (record.leadStage === "new") return "leads";
    if (record.leadStage === "quotation" && record.quotationStatus !== "sent") return "quotation";
    return "call-tracker";
  }
  return STEP_PAGE[record?.stage] ?? "";
}

// A lead can be actionable on more than one page at once (for example a new
// lead is also waiting in Lead Tracker). Cases normally have one page, except
// for the parallel Site Survey.
export function pagesOf(record) {
  if (!record?.id?.startsWith("L-")) {
    return [...new Set([pageOf(record), ...(surveyOpen(record) ? ["site-survey"] : []), ...(referenceOpen(record) ? ["make-reference"] : []), ...(tariffOpen(record) ? ["tariff-code-check"] : [])].filter(Boolean))];
  }
  if (record.status !== "open") return [];
  const pages = [];
  if (record.leadStage === "new") pages.push("leads");
  if (["new", "contacted", "quotation", "documentsReady"].includes(record.leadStage)) pages.push("call-tracker");
  if (record.quotationStatus !== "sent" && record.bpScNumber) pages.push("quotation");
  return pages;
}

// Default assignee ids of the page the record is on ([] when the page has none).
const defaultsOf = (record, defaults) => defaults?.[pageOf(record)] ?? [];

// Does the user have access to the page this lead / case is on?
export function hasPageAccess(user, record) {
  if (record?.id?.startsWith("L-")) return LEAD_PAGES.some((slug) => canAccessPage(user, slug));
  const slug = STEP_PAGE[record?.stage];
  return slug ? canAccessPage(user, slug) : true; // completed cases have no page
}

// A case with an open Site Survey (parallel to Payment Work Start) is also on the Site Survey page.
const onSurveyPage = (record) => !record?.id?.startsWith("L-") && surveyOpen(record);

// An Odisha case that was opened for Make Reference (open, or already done: its History) is also on that page.
const onReferencePage = (record) =>
  !record?.id?.startsWith("L-") && record?.state === "Odisha" && Boolean(record?.schedule?.makeReference?.timestamp);

// A Chhattisgarh Loan case whose Tariff Check runs beside Final 30% (open, or already done: its History) is also on the Tariff Check page.
const onTariffPage = (record) =>
  !record?.id?.startsWith("L-") && tariffParallel(record) && Boolean(record?.schedule?.tariffCheck?.timestamp);

// A Field Visit lead also belongs to the person who submitted it (besides the page's default assignee) on the
// Leads, Lead Tracker and Quotation pages only: the lead must be open, on one of those pages, and the user must have
// access to that page. Other lead sources stay with the default assignee only; cases are never affected.
export const isFieldVisitOf = (user, record) =>
  record?.id?.startsWith("L-") && record.source === "Field Visit" && record.status === "open"
  && Boolean(user?.name) && record.createdBy === user.name
  && pagesOf(record).some((slug) => LEAD_PAGES.includes(slug) && canAccessPage(user, slug));

export function recordIsOnPage(record, slug) {
  return pagesOf(record).includes(slug);
}

// Rule: admin / management see everything. Any other user sees only (1) work on a page they have access to
// AND (2) that is assigned to them: explicitly, or as a default assignee of that page. Unassigned work is
// visible to admin / management only until someone assigns it. A lead a user just added (still on the Leads
// page, not assigned yet) stays visible to its creator, otherwise they could not see what they entered.
export function canSee(user, record, defaults, { fieldVisit = true } = {}) {
  if (canAssign(user)) return true;
  const me = user?.id;
  if (!me) return false;
  const isDefault = (slug) => (defaults?.[slug] ?? []).includes(me);
  const isLead = record?.id?.startsWith("L-");
  const surveyOk = onSurveyPage(record) && canAccessPage(user, "site-survey")
    && (surveyAssigneeIds(record).includes(me) || isDefault("site-survey"));
  if (surveyOk) return true;
  // Make Reference is only for the page's default assignees (Settings > Assignees; no Assign button on that page).
  if (onReferencePage(record) && canAccessPage(user, "make-reference") && isDefault("make-reference")) return true;
  // Tariff Check beside Final 30%: the people it was assigned to, and the page's default assignees (admin / management see all above).
  if (onTariffPage(record) && canAccessPage(user, "tariff-code-check")
    && (tariffAssigneeIds(record).includes(me) || isDefault("tariff-code-check"))) return true;
  if (!hasPageAccess(user, record)) return false;
  if (fieldVisit && isFieldVisitOf(user, record)) return true;
  const ids = assigneeIds(record);
  if (ids.length) return ids.includes(me) || pagesOf(record).some(isDefault);
  if (isLead && record.leadStage === "new" && record.createdBy && record.createdBy === user?.name) return true;
  return defaultsOf(record, defaults).includes(me);
}

// Adds `assigneesLabel` / `assigneesAuto` (for the "Assigned To" column) to a record.
// Who the open Site Survey belongs to (default assignees of that page, else everyone with access to it).
function surveyLabel(record, users, defaults) {
  if (!onSurveyPage(record)) return {};
  const explicit = surveyAssigneeIds(record);
  if (explicit.length) {
    return {
      surveyAssigneesLabel: explicit.map((id) => users.find((u) => u.id === id)?.name).filter(Boolean).join(", "),
      surveyDefaultAssigneesLabel: names(defaults?.["site-survey"] ?? [], users, explicit),
      surveyAssigneesAuto: false,
      surveyAssignedBy: record.surveyAssignedBy,
      surveyAssignedAt: record.surveyAssignedAt,
    };
  }
  const ids = defaults?.["site-survey"] ?? [];
  if (ids.length) return { surveyAssigneesLabel: ids.map((id) => users.find((u) => u.id === id)?.name).filter(Boolean).join(", "), surveyAssigneesAuto: true, surveyAssigneesDefault: true };
  return { surveyAssigneesLabel: "", surveyAssigneesAuto: true, surveyAssigneesDefault: false };
}

// Who Make Reference belongs to: the page's default assignees (it has no explicit assignment).
function referenceLabel(record, users, defaults) {
  if (!onReferencePage(record)) return {};
  const ids = defaults?.["make-reference"] ?? [];
  return { referenceAssigneesLabel: names(ids, users) };
}

// Who the Tariff Check beside Final 30% belongs to: the people it was assigned to, else the page's default assignees.
function tariffLabel(record, users, defaults) {
  if (!tariffBesideStage(record) || !record?.schedule?.tariffCheck?.timestamp) return {};
  const explicit = tariffAssigneeIds(record);
  if (explicit.length) {
    return {
      tariffAssigneesLabel: names(explicit, users),
      tariffDefaultAssigneesLabel: names(defaults?.["tariff-code-check"] ?? [], users, explicit),
      tariffAssigneesAuto: false,
      tariffAssignedBy: record.tariffAssignedBy,
      tariffAssignedAt: record.tariffAssignedAt,
    };
  }
  const ids = defaults?.["tariff-code-check"] ?? [];
  return { tariffAssigneesLabel: names(ids, users), tariffAssigneesAuto: true, tariffAssigneesDefault: ids.length > 0 };
}

export function withAssignees(record, users, defaults) {
  const extra = { ...surveyLabel(record, users, defaults), ...referenceLabel(record, users, defaults), ...tariffLabel(record, users, defaults) };
  return { ...withMainAssignees(record, users, defaults), ...extra };
}

// Names of user ids, leaving out the ids in `skip`.
function names(ids, users, skip = []) {
  return ids.filter((id) => !skip.includes(id)).map((id) => users.find((u) => u.id === id)?.name).filter(Boolean).join(", ");
}

function withMainAssignees(record, users, defaults) {
  const ids = assigneeIds(record);
  if (ids.length) {
    const named = ids.map((id) => users.find((u) => u.id === id)?.name).filter(Boolean);
    // The page's default assignees are listed after the temporary assignee(s) (Assigned To column).
    return { ...record, assigneesLabel: named.join(", "), assigneesAuto: false, defaultAssigneesLabel: names(defaultsOf(record, defaults), users, ids) };
  }
  const byDefault = defaultsOf(record, defaults);
  if (byDefault.length) {
    const names = byDefault.map((id) => users.find((u) => u.id === id)?.name).filter(Boolean);
    // Field Visit lead: the submitter is shown next to the default assignee.
    if (record?.id?.startsWith("L-") && record.source === "Field Visit" && record.createdBy && !names.includes(record.createdBy)) names.push(record.createdBy);
    return { ...record, assigneesLabel: names.join(", "), assigneesAuto: true, assigneesDefault: true };
  }
  return { ...record, assigneesLabel: "", assigneesAuto: true };
}
