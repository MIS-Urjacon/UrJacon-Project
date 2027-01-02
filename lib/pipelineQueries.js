import { db } from "@/lib/pg";
import { canAccessPage, GRANTABLE_PAGES, STEP_PAGE } from "@/lib/access";
import { canAssign, canSee, withAssignees } from "@/lib/assign";
import { FOLLOW_UP_PAGES, LEAD_STAGES } from "@/lib/leadConstants";
import { sqlReadCases, sqlReadLeads } from "@/lib/sql";
import { attachDocuments } from "@/lib/caseDocumentsQuery";
import { attachComments } from "@/lib/caseComments";
import { assignedWhere, bankBranchWhere, portalWhere } from "@/lib/tableFilterSql";
import { normalizeCase } from "@/lib/store";
import { ALL_STEPS, FLOW, hasTat, surveyOpen, referenceOpen, tariffOpen } from "@/lib/workflow";
import { balanceOf, slimCase, slimCaseParts, slimLead } from "@/lib/dashboardData";
import { requestedFilterFields, sqlTableFilters, tableFilterOptions } from "@/lib/tablePagination";

const LEAD_PAGES = ["leads", "call-tracker", "quotation"];
const LEAD_FILTERS = { bp: "bp_sc_number", customer: "customer_name", source: "source", brand: "brand", branch: "branch" };
const CASE_FILTERS = { bp: "bp_sc_number", customer: "customer_name", state: "state", branch: "branch", dealer: "dealer", route: "route", paymentMode: "payment_mode" }; // `state` is only used by pages with sub-sections (Inspection Pending: CG / Odisha), no dropdown
const LEAD_OPTION_KEYS = { bp: "bpScNumber", customer: "customerName", source: "source", brand: "brand", branch: "branch" };
const CASE_OPTION_KEYS = { bp: "bpScNumber", customer: "customerName", branch: "branch", dealer: "dealer", route: "route" }; // state and payment mode have fixed lists in the page
const optionGetters = (keys) => Object.fromEntries(Object.entries(keys).map(([key, name]) => [key, (row) => row[name]]));
const LEAD_FILTER_VALUES = optionGetters(LEAD_OPTION_KEYS);
const CASE_FILTER_VALUES = optionGetters(CASE_OPTION_KEYS);
const CASE_ASSIGNEE_KEYS = ["assignedTo", "assignedToIds", "surveyAssignedTo", "surveyAssignedToIds", "tariffAssignedTo", "tariffAssignedToIds"];

function jsonFields(sql, value, keys) {
  return sql`(select coalesce(jsonb_object_agg(key, (${value}) -> key), '{}'::jsonb)
    from unnest(${keys}::text[]) as key where (${value}) -> key is not null)`;
}

function leadFields(sql, columns, keys) {
  return sql`((${columns} || ${jsonFields(sql, sql`q.live`, keys)}) -
    array(select jsonb_array_elements_text(coalesce(l.extra #> '{_db,absent}', '[]'::jsonb))))
    || ${jsonFields(sql, sql`l.extra #> '{_db,override}'`, keys)}`;
}

// A case with an open row in Issues & Problems (a customer issue or a Fix deal) is taken out of the working lists of the step pages and
// the sidebar numbers: it is handled only from Issues & Problems and returns by itself when the issue is closed. NOT counted: a Revert row
// (the case must be worked on at the page it was sent back to) and a page issue (Report Issue / Login Hold / JE / Portal send-backs:
// `case_issue_at` is set; the case waits at Document Receive for its fix).
function trackerIssueSql(sql) {
  return sql`exists (select 1 from issue_tracker t where t.case_id = c.id and t.resolved_at is null and t.case_issue_at is null
    and coalesce(t.issue_type, '') <> 'Revert')`;
}

// Lead Tracker: a lead the user has already worked on is "Submitted": it stays in the Pending list but after the others, instead of
// jumping back to the top. It is one when it was worked on today (a call / visit entry or a sent quotation) or its next follow-up is after
// today; on the follow-up day it is Pending again. A lead with an open reported issue stays Pending. Days are India days.
// Used inside a query where `l` is the lead and `q` its quotation (quote_sent).
export function submittedSql(sql) {
  const today = sql`(now() at time zone 'Asia/Kolkata')::date`;
  const day = (value) => sql`(${value} at time zone 'Asia/Kolkata')::date`;
  return sql`(coalesce(l.extra #>> '{issue,open}', '') <> 'true' and (
    exists (select 1 from call_tracker t where t.lead_id = l.id and ${day(sql`t.timestamp`)} = ${today})
    or (${day(sql`l.planned_date`)} > ${today} and exists (select 1 from call_tracker t where t.lead_id = l.id))
    or coalesce(${day(sql`case when q.quote_sent ~ '^\\d{4}-\\d{2}-\\d{2}T' then q.quote_sent::timestamptz end`)} = ${today}, false)
  ))`;
}

// Make Reference (Odisha only) is open from Dispatch until it is submitted; its page row is made when Dispatch is submitted
// (referenceOpen in lib/workflow.js is the same rule for one loaded case).
function referenceOpenSql(sql) {
  return sql`(c.state = 'Odisha' and c.stage not in ('done', 'lostDeal')
    and exists (select 1 from case_visits v where v.case_id = c.id and v.step_key = 'dispatch' and v.actual_date is not null)
    and exists (select 1 from case_visits v where v.case_id = c.id and v.step_key = 'makeReference')
    and not exists (select 1 from case_visits v where v.case_id = c.id and v.step_key = 'makeReference' and v.actual_date is not null))`;
}

// Tariff Check beside Final 30% (Chhattisgarh Loan, `tariffParallel` marker in the case extra, set when Plant Commissioning is submitted):
// open until it is submitted (tariffOpen in lib/workflow.js is the same rule for one loaded case).
function tariffOpenSql(sql) {
  return sql`(c.state = 'Chhattisgarh' and c.stage not in ('done', 'lostDeal', 'tariffCheck')
    and c.extra ->> 'tariffParallel' = 'true'
    and exists (select 1 from case_visits v where v.case_id = c.id and v.step_key = 'tariffCheck')
    and not exists (select 1 from case_visits v where v.case_id = c.id and v.step_key = 'tariffCheck' and v.actual_date is not null))`;
}

// `reference: false` leaves out the Make Reference clause (a page other than Make Reference must not list a case only because of it).
function visibility(sql, user, defaults, kind, { reference: withReference = true, referenceDone = false, tariff: withTariff = true, tariffDone = false } = {}) {
  if (canAssign(user)) return sql`true`;
  const hasDefaults = Object.keys(defaults).filter((page) => defaults[page].length);
  const allowed = GRANTABLE_PAGES.filter((page) => canAccessPage(user, page));
  const managed = GRANTABLE_PAGES.filter((page) =>
    hasDefaults.includes(page) ? defaults[page].includes(user.id) : allowed.includes(page));
  const defaultForMe = hasDefaults.filter((page) => defaults[page].includes(user.id));
  const canManage = (page) => sql`${page} = any(${managed}::text[])`;
  const own = (ids) => sql`${user.id} = any(${ids})`;
  const fallback = kind === "lead"
    ? sql`${LEAD_PAGES.some((page) => allowed.includes(page))}`
    : sql`page_slug is null or page_slug = any(${allowed}::text[])`;
  const activeMain = kind === "lead"
    ? sql`status = 'open' and (
        (lead_stage = 'new' and ${canManage(sql`'leads'`)})
        or (lead_stage = any(${LEAD_STAGES}::text[]) and ${canManage(sql`'call-tracker'`)})
        or (quote_status is distinct from 'sent' and bp_sc_number <> '' and ${canManage(sql`'quotation'`)}))`
    : canManage(sql`page_slug`);
  const survey = kind === "case"
    ? sql`or (survey_open and (${own(sql`survey_assignees`)} or ${canManage(sql`'site-survey'`)}))`
    : sql``;
  // Make Reference runs beside the case's own page: whoever manages that page sees the open ones.
  const reference = kind === "case" && withReference
    ? sql`or ((reference_open ${referenceDone ? sql`or step_done` : sql``}) and ${canManage(sql`'make-reference'`)})`
    : sql``;
  // Tariff Check beside Final 30%: whoever manages the Tariff Check page sees the open ones (and, on that page's History, the done ones).
  const tariff = kind === "case" && withTariff
    ? sql`or ((tariff_open ${tariffDone ? sql`or step_done` : sql``}) and (${own(sql`tariff_assignees`)} or ${canManage(sql`'tariff-code-check'`)}))`
    : sql``;
  // A Field Visit lead is also visible to the user who submitted it (lib/assign.js isFieldVisitOf).
  const submitter = kind === "lead" && user.name
    ? sql`or (${fallback} and source = 'Field Visit' and status = 'open' and created_by = ${user.name})`
    : sql``;
  return sql`(
    (case when cardinality(assignees) > 0 then ${own(sql`assignees`)} or (${activeMain})
      when page_slug = any(${hasDefaults}::text[]) then page_slug = any(${defaultForMe}::text[])
      else (${fallback}) end)
    ${submitter}
    ${survey}
    ${reference}
    ${tariff})`;
}

export function assignees(sql, arrayKey, singleKey) {
  return sql`case when jsonb_typeof(extra -> ${arrayKey}) = 'array'
    and extra -> ${arrayKey} <> '[]'::jsonb
    then array(select jsonb_array_elements_text(extra -> ${arrayKey}))
    else array_remove(array[nullif(extra ->> ${singleKey}, '')], null) end`;
}

// Rows are in FIFO order: the oldest Timestamp (`order_at` of the source) first. `top` (optional SQL boolean) lists the rows that come
// first on the page, before that order.
async function pageRows(sql, source, scope, filterColumns, counts, query, top = sql`false`, extraWhere = sql``) {
  const filters = sql`${sqlTableFilters(sql, query, filterColumns)} ${extraWhere}`;
  const [{ total, page, ids, counts: tabCounts }] = await sql`
    with visible as materialized (${source}),
    scoped as materialized (select * from visible where ${scope}),
    filtered as materialized (
      select id, order_at, ${top} top from scoped
      where true ${filters}
    ), totals as (
      select count(*)::int total,
        least(${query.page}::numeric, greatest(1, ceil(count(*)::numeric / ${query.pageSize}::int)))::int page
      from filtered
    )
    select total, page,
      array(select id from filtered order by top desc, order_at asc nulls last, id
        limit ${query.pageSize} offset ((page::bigint - 1) * ${query.pageSize})) ids,
      (select jsonb_build_object(${counts}) from visible) counts
    from totals`;
  return { ids, total, page, pageSize: query.pageSize, pages: Math.max(1, Math.ceil(total / query.pageSize)), counts: tabCounts };
}

function optionRows(sql, source, scope, columns, query, withSurvey = false) {
  return sql`select id, option_record ${withSurvey ? sql`, survey_open, reference_open, tariff_open` : sql``} from (${source}) visible
    where (${scope}) ${sqlTableFilters(sql, query, columns)}
    order by sort_at desc nulls last, id limit ${query.pageSize}`;
}

function present(page, rows, user, users, defaults) {
  const { ids, ...result } = page;
  const byId = new Map(rows.map((row) => [row.id, row]));
  return { ...result, rows: ids.map((id) => byId.get(id)).filter((row) => row && canSee(user, row, defaults))
    .map((row) => withAssignees(row, users, defaults)) };
}

export async function queryLeadPage(query, user, users, defaults) {
  const sql = db();
  const optionKeys = query.optionsOnly ? requestedFilterFields(query.params, LEAD_OPTION_KEYS) : {};
  const [optionKey] = Object.keys(optionKeys);
  if (query.optionsOnly && !optionKey) return { filterOptions: {} };
  const view = query.params.get("view") || "leads";
  const tab = query.params.get("tab") || (view === "leads" ? "open" : "pending");
  const leadStatus = (status) => sql`status = ${status} and (${status} <> 'open' or lead_stage = 'new')`;
  const calls = sql`status = 'open' and lead_stage = any(${LEAD_STAGES}::text[])`;
  // Call Back Later / Visit Required have their own pages; Lead Tracker keeps the other open leads.
  const moved = Object.values(FOLLOW_UP_PAGES);
  const tracker = sql`${calls} and coalesce(outcome, '') <> all(${moved}::text[])`;
  const followUp = FOLLOW_UP_PAGES[view] ? sql`${calls} and outcome = ${FOLLOW_UP_PAGES[view]}` : null;
  const toCall = sql`${tracker} and not coalesce(submitted, false)`;
  const pending = sql`status = 'open' and quote_status is distinct from 'sent' and bp_sc_number <> ''`;
  const history = sql`nullif(quote_status, '') is not null and nullif(quote_created, '') is not null`;
  const scope = view === "leads" ? leadStatus(tab) : view === "call-tracker" ? tracker : followUp ? followUp
    : view === "quotation" ? (tab === "history" ? history : pending) : sql`true`;
  const counts = view === "leads"
    ? sql`'open', count(*) filter (where ${leadStatus("open")}), 'converted', count(*) filter (where ${leadStatus("converted")}), 'lost', count(*) filter (where ${leadStatus("lost")})`
    : view === "quotation" ? sql`'pending', count(*) filter (where ${pending}), 'history', count(*) filter (where ${history})`
      : view === "call-tracker" ? sql`'pending', count(*) filter (where ${toCall})`
        : sql`'pending', count(*) filter (where ${scope})`;
  const search = query.query ? sql`lower(concat_ws(' ', id, bp_sc_number, customer_name, mobile, village, email, address,
    source, brand, agent, state, branch, dealer, liaisoning, route, product_code, remark, outcome, lost_reason, status,
    deal_amount, kw_wanted, quotation_reference, q.number, converted_case_id,
    (select string_agg(concat_ws(' ', t.remark, t.by_user, t.visit_by, t.response, t.contact_type), ' ')
       from call_tracker t where t.lead_id = l.id)))` : sql`''`;
  const optionRecord = optionKey ? leadFields(sql, sql`jsonb_build_object(
    'id', l.id, 'status', l.status, 'leadStage', l.lead_stage, 'bpScNumber', l.bp_sc_number, 'source', l.source,
    'createdBy', l.created_by, 'assignedTo', l.extra -> 'assignedTo', 'assignedToIds', l.extra -> 'assignedToIds',
    ${optionKeys[optionKey]}::text, l.${sql(LEAD_FILTERS[optionKey])})`,
  ["id", "status", "leadStage", "bpScNumber", "source", "createdBy", "assignedTo", "assignedToIds", "quotationStatus", optionKeys[optionKey]]) : null;
  const source = sql`
    select * from (
      select l.id, l.bp_sc_number, l.customer_name, l.source, l.brand, l.branch, l.status, l.lead_stage, l.created_by, l.outcome,
        q.quote_status, q.quote_created, ${search} search_text,
        ${submittedSql(sql)} submitted,
        ${optionRecord ? sql`${optionRecord} option_record,` : sql``}
        ${tab === "history"
          ? sql`coalesce(nullif(q.quote_created, ''), nullif(q.quote_sent, ''), to_char(coalesce(l.updated_at, l.timestamp) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))`
          : sql`coalesce(l.updated_at, l.timestamp)`} sort_at,
        l.timestamp order_at,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        case when l.lead_stage = 'new' then 'leads'
          when l.lead_stage = 'quotation' and q.quote_status is distinct from 'sent' then 'quotation'
          else 'call-tracker' end page_slug
      from leads l
      left join lateral (
        select q.extra #>> '{live,quotationStatus}' quote_status,
          q.extra #>> '{live,quotationCreatedAt}' quote_created,
          q.extra #>> '{live,quotationSentAt}' quote_sent, q.number, q.extra -> 'live' live
        from quotation q where q.lead_id = l.id
        order by coalesce(q.extra -> 'current' = 'true'::jsonb, false) desc, q.revision desc limit 1
      ) q on true
    ) pipeline where ${visibility(sql, user, defaults, "lead")}`;
  // Source: every source present in this tab, not only the ones among the first rows. The chosen source is left out of the
  // conditions so the other sources stay in the list.
  const allSources = async () => {
    const params = new URLSearchParams(query.params);
    params.delete("filter.source");
    const found = await sql`select distinct source from (${source}) visible
      where (${scope}) and coalesce(source, '') <> '' ${sqlTableFilters(sql, { ...query, params }, LEAD_FILTERS)}
      order by source`;
    return found.map((row) => row.source);
  };
  if (query.optionsOnly && optionKey === "source") return { filterOptions: { source: await allSources() } };
  if (query.optionsOnly) {
    const records = (await optionRows(sql, source, scope, LEAD_FILTERS, query)).map((row) => row.option_record);
    return { filterOptions: tableFilterOptions(records.filter((row) => canSee(user, row, defaults)), optionGetters(optionKeys)) };
  }
  const inCalls = view === "call-tracker";
  const wanted = inCalls ? query.params.get("filter.submitted") : "";
  const onlySubmitted = wanted === "Submitted" ? sql`and coalesce(submitted, false)` : wanted === "Not submitted" ? sql`and not coalesce(submitted, false)` : undefined;
  // Assigned To: a Field Visit lead is also shown with the person who submitted it.
  const person = query.params.get("filter.assigned") || "";
  const extraWhere = sql`${onlySubmitted ?? sql``} ${assignedWhere(sql, person, users, defaults, { also: sql`(scoped.source = 'Field Visit' and btrim(scoped.created_by) = ${person})` })}`;
  const page = await pageRows(sql, source, scope, LEAD_FILTERS, counts, query, inCalls ? sql`not coalesce(submitted, false)` : undefined, extraWhere);
  const result = present(page, await sqlReadLeads(page.ids), user, users, defaults);
  if (inCalls && page.ids.length) {
    const done = new Set((await sql`select id from (${source}) visible where submitted and id = any(${page.ids}::text[])`).map((row) => row.id));
    result.rows = result.rows.map((row) => (done.has(row.id) ? { ...row, submitted: true } : row));
  }
  return { ...result, filterOptions: { ...tableFilterOptions(result.rows, LEAD_FILTER_VALUES), source: await allSources() } };
}

// Older cases at the few stages repaired by normalizeCase need the same interpretation in every API
// (the case pages and the sidebar counts).
function repairCandidate(sql) {
  return sql`(c.stage in ('login', 'nameCheck', 'siteSurvey', 'cash')
      or (c.stage = 'done' and c.workflow_version >= 2 and
          (c.workflow_version < 3 or not exists (
            select 1 from case_visits s where s.case_id = c.id and s.step_key = 'warranty' and s.actual_date is not null
          ))))`;
}

async function repairedIds(sql) {
  const repairs = await sql`select id from cases c where ${repairCandidate(sql)}`;
  return repairs.map(({ id }) => id);
}

let repairsInFlight;

function readRepairedCases(sql) {
  repairsInFlight ??= repairedIds(sql)
    .then(sqlReadCases)
    .then((rows) => rows.map(normalizeCase))
    .finally(() => { repairsInFlight = undefined; });
  return repairsInFlight;
}

// Legacy cases still go through the workflow normalizer. Select its inputs and the
// fields needed for the current view, including Dashboard balances.
async function readRepairWorkflow(sql, step, { dashboard = false, visibilityOnly = false, caseIds } = {}) {
  const needsAccess = dashboard || visibilityOnly;
  const accessFields = needsAccess ? sql`, jsonb_build_array(
    c.extra -> 'assignedTo', c.extra -> 'assignedToIds', c.extra -> 'surveyAssignedTo', c.extra -> 'surveyAssignedToIds',
    c.extra -> 'tariffAssignedTo', c.extra -> 'tariffAssignedToIds'
  ),
    ((c.extra #> '{_db,override}') ?| array['id','stage','timestamp','steps','schedule','issue','issues','workflowVersion',
      'customerName','state','dealAmount','preferredPaymentMode','assignedTo','assignedToIds','surveyAssignedTo','surveyAssignedToIds'])
    or (c.extra -> '_db') ?| array['steps','schedule','issueShape']` : sql``;
  const dashboardFields = dashboard ? sql`, jsonb_build_array(
    coalesce(c.customer_name, ''), coalesce(c.preferred_payment_mode, ''), c.state, c.deal_amount
  )` : sql``;
  const submittedAt = sql`case when coalesce(s.extra -> '_db', '{}'::jsonb) ? 'submittedAt' then s.extra #> '{_db,submittedAt}'
    else to_jsonb(to_char(s.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) end`;
  const dashboardStep = dashboard ? sql`|| jsonb_build_object(
    'submittedAt', ${submittedAt}
  ) || ${jsonFields(sql, sql`s.extra`, ["balanceDue", "balanceRecovered"])} ||
  case when s.step_key = 'balanceClearance' then jsonb_build_object(
    'totalAmount', coalesce(s.extra -> 'totalAmount', to_jsonb(b.total_amount)),
    'amountReceived', coalesce(s.extra -> 'amountReceived', to_jsonb(b.amount_received)),
    'remainingBalance', coalesce(s.extra -> 'remainingBalance', to_jsonb(b.remaining_balance))
  ) else '{}'::jsonb end` : sql``;
  // Pack just the needed columns so the pooler sends one result row without repeated field names.
  const [{ cases }] = await sql`
    select coalesce(jsonb_agg(jsonb_build_array(
      c.id, workflow.stage,
      to_char(c.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      case when (${!needsAccess && step === ""} and workflow.stage <> 'done' and c.workflow_version < 4)
        or coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'workflowVersion' then null
        else coalesce(c.extra #> '{_db,override,workflowVersion}', to_jsonb(c.workflow_version)) end,
      case
        when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then ${needsAccess ? sql`null` : sql`c.extra #> '{_db,override,issue}'`}
        when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then null
        else i.issue end,
      steps.data, schedule.data ${accessFields} ${dashboardFields}
    ) ${dashboard ? sql`order by c.id` : sql``}), '[]'::jsonb) cases
    from cases c
    cross join lateral (select coalesce(c.extra #>> '{_db,override,stage}', c.stage) stage) workflow
    left join lateral (
      select jsonb_build_object(
        'open', status = 'open', 'fromStep', from_step, 'reportedAt',
        to_char(reported_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        ${dashboard ? sql`, 'type', issue_type, 'fromLabel', from_label` : sql``}) issue
      from issues where case_id = c.id order by reported_at desc, id desc limit 1
    ) i on true
    left join lateral (
      select jsonb_object_agg(s.step_key, jsonb_strip_nulls(jsonb_build_object(
        'status', coalesce(s.extra #>> '{_db,status}', case when s.actual_date is null then 'hold' else 'done' end),
        'submittedAt', case when ${step} <> '' or (workflow.stage = 'nameCheck' and s.step_key = 'documentReceive') then
          coalesce(s.extra #> '{_db,submittedAt}', to_jsonb(to_char(s.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))) end,
        'route', coalesce(s.extra -> 'route', to_jsonb(l.route)),
        'cashOrLoan', coalesce(s.extra -> 'cashOrLoan', to_jsonb(p.payment_mode)),
        'paymentReceived', coalesce(s.extra -> 'paymentReceived', to_jsonb(r.payment_received)),
        'aadhaar', case when s.step_key = 'nameCheck' and s.extra -> 'aadhaar' not in ('null'::jsonb, 'false'::jsonb, '0'::jsonb, '""'::jsonb) then true end
      )) ${dashboardStep}) data
      from (
        select distinct on (step_key) case_id, attempt, step_key, actual_date, extra
        from case_visits
        where case_id = c.id and (submitted_by is not null or extra #> '{_db,sub}' = 'true'::jsonb)
          and (${dashboard || step !== ""} or workflow.stage = 'done'
            or step_key = any(${["documentReceive", ...FLOW, ...(visibilityOnly ? ["siteSurvey"] : [])]}::text[]))
        order by step_key, attempt desc
      ) s
      left join login_pmsg l on s.step_key = 'login' and l.case_id = s.case_id and l.attempt = s.attempt
      left join payment_work_start p on s.step_key = 'paymentWorkStart' and p.case_id = s.case_id and p.attempt = s.attempt
      left join "90_percent_payment_received" r on s.step_key = 'cashPaymentReceived' and r.case_id = s.case_id and r.attempt = s.attempt
      ${dashboard ? sql`left join balance_clearance b on s.step_key = 'balanceClearance' and b.case_id = s.case_id and b.attempt = s.attempt` : sql``}
    ) steps on true
    left join lateral (
      select jsonb_object_agg(s.step_key, jsonb_build_object('timestamp',
        coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
        ${dashboard ? sql`, 'plannedDate', coalesce(s.extra #> '{_db,planned}', to_jsonb(to_char(s.planned_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))` : sql``}))
        filter (where not coalesce(s.extra -> '_db', '{}'::jsonb) ? 'noSchedule') data
      from (
        select distinct on (step_key) step_key, timestamp, extra ${dashboard ? sql`, planned_date` : sql``}
        from case_visits where case_id = c.id
          ${dashboard ? sql`` : sql`and ${step} <> '' and step_key in ('nameCheck', ${step})`}
        order by step_key, attempt desc
      ) s
    ) schedule on true
    where ${caseIds ? sql`c.id = any(${caseIds}::text[])` : repairCandidate(sql)}`;
  const legacyIds = needsAccess ? cases.filter((row) => row[8]).map(([id]) => id) : [];
  const legacy = new Map((legacyIds.length ? await sqlReadCases(legacyIds) : []).map((row) => [row.id, row]));
  return cases.map(([id, stage, timestamp, workflowVersion, issue, steps, schedule, assigned, , dashboardData]) => {
    if (legacy.has(id)) return normalizeCase(legacy.get(id));
    const row = { id, stage, timestamp, workflowVersion, issue, steps: steps ?? {}, schedule: schedule ?? {} };
    if (assigned) CASE_ASSIGNEE_KEYS.forEach((key, index) => { row[key] = assigned[index]; });
    if (dashboardData) {
      const [customerName, preferredPaymentMode, state, dealAmount] = dashboardData;
      Object.assign(row, { customerName, preferredPaymentMode, state, dealAmount });
    }
    return normalizeCase(row);
  });
}

export async function loadRepaired(sql, step) {
  return (await readRepairWorkflow(sql, step)).map((c) => ({
    id: c.id, stage: c.stage, survey_open: surveyOpen(c), reference_open: referenceOpen(c), tariff_open: tariffOpen(c), issue_open: Boolean(c.issue?.open),
    step_done: c.steps?.[step]?.status === "done", arrived_at: c.schedule?.[step]?.timestamp || c.timestamp,
    submitted_at: c.steps?.[step]?.submittedAt || "",
  }));
}

export async function queryCasePage(query, user, users, defaults) {
  const sql = db();
  const optionKeys = query.optionsOnly ? requestedFilterFields(query.params, CASE_OPTION_KEYS) : {};
  const [optionKey] = Object.keys(optionKeys);
  if (query.optionsOnly && !optionKey) return { filterOptions: {} };
  const step = query.params.get("step") || "";
  const tab = query.params.get("tab") || "pending";
  const issueTabs = query.params.get("issueTabs") === "1";
  // issueTabs=pending: no Issue data tab (Document Receive); a case with an open issue stays in Pending and out of History.
  const issuesInPending = query.params.get("issueTabs") === "pending";
  const waiting = step === "siteSurvey" ? sql`survey_open` : step === "makeReference" ? sql`reference_open` : step === "tariffCheck" ? sql`(stage = ${step} or tariff_open)` : sql`stage = ${step}`;
  const showingIssue = issueTabs || issuesInPending ? sql`stage = ${step} and issue_open` : sql`false`;
  const pending = sql`${waiting} and ${issueTabs ? sql`not issue_open` : sql`true`} and not tracker_issue`;
  const issues = issueTabs ? sql`${waiting} and issue_open` : sql`false`;
  // Login Hold sends the case to Document Receive, so Login's History also lists it (sent back) while it is elsewhere.
  const history = step === "login"
    ? sql`(step_done or (step_held and stage <> ${step})) and not (${showingIssue})`
    : sql`step_done and not (${showingIssue})`;
  const scope = tab === "history" ? history : tab === "issues" ? issues : pending;
  const counts = sql`'pending', count(*) filter (where ${pending}), 'onIssue', count(*) filter (where ${waiting} and tracker_issue), 'issues', count(*) filter (where ${issues}),
    'history', count(*) filter (where ${history})`;
  const search = query.query ? sql`lower(concat_ws(' ', c.id, c.bp_sc_number, c.customer_name, c.mobile, c.village,
    c.email, c.address, c.state, c.branch, c.dealer, c.liaisoning, c.route, c.product_code, c.brand, c.field_staff,
    c.lead_source, c.deal_amount, c.kw_wanted, current_issue.details, current_issue.issue_type,
    (select string_agg(concat_ws(' ', s.remark, s.submitted_by, s.hold_reason), ' ')
       from case_visits s where s.case_id = c.id)))` : sql`''`;
  const repaired = await loadRepaired(sql, step);
  const all = canAssign(user);
  const caseAccess = all ? sql`'{}'::jsonb` : sql`jsonb_strip_nulls(jsonb_build_object(
    'id', c.id, 'stage', eff.stage,
    'assignedTo', c.extra -> 'assignedTo', 'assignedToIds', c.extra -> 'assignedToIds',
    'surveyAssignedTo', c.extra -> 'surveyAssignedTo', 'surveyAssignedToIds', c.extra -> 'surveyAssignedToIds',
    'tariffAssignedTo', c.extra -> 'tariffAssignedTo', 'tariffAssignedToIds', c.extra -> 'tariffAssignedToIds',
    'needsNormalization', (
      c.extra #> '{_db,override}' ?| array['id','stage','steps','issue','issues','workflowVersion','assignedTo','assignedToIds','surveyAssignedTo','surveyAssignedToIds']
      or c.extra -> '_db' ?| array['steps','issueShape']
      or (c.stage = 'done' and c.workflow_version >= 2 and repaired.id is null)
    )
  ))`;
  const optionRecord = optionKey ? sql`${caseAccess} || jsonb_build_object(
    ${optionKeys[optionKey]}::text, coalesce((c.extra #> '{_db,override}') -> ${optionKeys[optionKey]}::text, to_jsonb(c.${sql(CASE_FILTERS[optionKey])}))
  )` : null;
  const source = sql`
    select * from (
      select c.id, c.bp_sc_number, c.customer_name, c.state, c.branch, c.dealer, c.route, eff.stage,
        -- Payment mode for the page filter: the mode chosen at Payment Work Start, else at Document Receive, else the lead's preference.
        coalesce(nullif((select p.payment_mode from payment_work_start p where p.case_id = c.id order by p.attempt desc limit 1), ''),
          nullif((select d.payment_mode from document_receive d where d.case_id = c.id order by d.attempt desc limit 1), ''),
          nullif(c.preferred_payment_mode, ''), '') payment_mode,
        ${optionRecord ? sql`${optionRecord} option_record,` : sql``}
        coalesce(repaired.survey_open, eff.stage not in ('done', 'lostDeal') and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false)) survey_open,
        coalesce(repaired.reference_open, ${referenceOpenSql(sql)}) reference_open,
        coalesce(repaired.tariff_open, ${tariffOpenSql(sql)}) tariff_open,
        coalesce(repaired.issue_open, case
          when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then (c.extra #>> '{_db,override,issue,open}') = 'true'
          when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then false
          else current_issue.status = 'open' end, false) issue_open,
        coalesce(repaired.step_done, states.step_done, false) step_done,
        coalesce(states.step_held, false) step_held,
        -- A reverted case is marked (red dot, listed first) only while it waits at the page it was reverted TO; once it is processed to a
        -- further page the mark is gone (the Revert row in Issues & Problems still closes when the case reaches the page it came from).
        coalesce(c.extra #>> '{revert,open}' = 'true' and coalesce(nullif(c.extra #>> '{revert,toStep}', ''), eff.stage) = eff.stage, false) revert_open,
        ${trackerIssueSql(sql)} tracker_issue,
        ${search} search_text,
        ${tab === "history"
          ? sql`nullif(coalesce(repaired.submitted_at, states.submitted_at), '')`
          : sql`coalesce(repaired.arrived_at, timing.ts, to_char(c.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))`} sort_at,
        -- The Timestamp column (arrival at this page), in both tabs: the FIFO order.
        coalesce(repaired.arrived_at, timing.ts, to_char(c.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) order_at,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        ${assignees(sql, "surveyAssignedToIds", "surveyAssignedTo")} survey_assignees,
        ${assignees(sql, "tariffAssignedToIds", "tariffAssignedTo")} tariff_assignees,
        (${sql.json(STEP_PAGE)}::jsonb ->> eff.stage) page_slug
      from cases c
      left join jsonb_to_recordset(${sql.json(repaired)}::jsonb) as repaired(
        id text, stage text, survey_open boolean, reference_open boolean, tariff_open boolean, issue_open boolean, step_done boolean, arrived_at text, submitted_at text
      ) on repaired.id = c.id
      cross join lateral (select coalesce(repaired.stage, c.stage) stage) eff
      left join lateral (
        select status, details, issue_type from issues i where i.case_id = c.id order by reported_at desc, id desc limit 1
      ) current_issue on true
      left join lateral (
        select coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ts
        from case_visits s where s.case_id = c.id and s.step_key = ${step} order by attempt desc limit 1
      ) timing on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login' or (step_key = 'nameCheck' and c.workflow_version < 4)) login_done,
          bool_or(done) filter (where step_key = 'agreementUpload') agreement_done,
          bool_or(done) filter (where step_key = 'siteSurvey') survey_done,
          bool_or(done) filter (where step_key = ${step}) step_done,
          bool_or(held) filter (where step_key = ${step}) step_held,
          max(submitted_at) filter (where step_key = ${step}) submitted_at
        from (
          select distinct on (step_key) step_key,
            coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done,
            coalesce(s.extra #>> '{_db,status}' = 'hold', s.actual_date is null and s.hold_reason is not null) held,
            case when coalesce(s.extra -> '_db', '{}'::jsonb) ? 'submittedAt' then s.extra #>> '{_db,submittedAt}'
              else coalesce(to_char(s.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
                to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) end submitted_at
          from case_visits s
          where s.case_id = c.id and s.step_key = any(${[step, "login", "nameCheck", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true
    ) pipeline where ${visibility(sql, user, defaults, "case", { reference: step === "makeReference", referenceDone: step === "makeReference", tariff: step === "tariffCheck", tariffDone: step === "tariffCheck" })}`;
  if (query.optionsOnly) {
    const matches = await optionRows(sql, source, scope, CASE_FILTERS, query, !all);
    const uncommonIds = matches.filter((row) => row.option_record.needsNormalization).map((row) => row.id);
    const uncommon = new Map((uncommonIds.length ? await sqlReadCases(uncommonIds) : []).map((row) => [row.id, normalizeCase(row)]));
    const records = matches.map(({ option_record, survey_open, reference_open, tariff_open, id }) => option_record.needsNormalization ? uncommon.get(id) : {
      ...option_record,
      steps: survey_open ? { login: { status: "done" } } : {},
      // Make Reference rows: enough for the visibility check of lib/assign.js (Odisha case opened for the page).
      ...(reference_open ? { state: "Odisha", schedule: { makeReference: { timestamp: "open" } } } : {}),
      ...(tariff_open ? { state: "Chhattisgarh", tariffParallel: true, schedule: { tariffCheck: { timestamp: "open" } } } : {}),
    });
    return { filterOptions: tableFilterOptions(records.filter((row) => row && canSee(user, row, defaults)), optionGetters(optionKeys)) };
  }
  // Pending tab: a reverted case that is waiting on this page comes first.
  const top = tab === "pending" ? sql`(stage = ${step} and revert_open)` : sql`false`;
  // Date range (filter.dateFrom / filter.dateTo, yyyy-mm-dd, India time): the day the case arrived at this page (Pending) or the day it was done (History).
  const day = (key) => { const v = query.params.get(`filter.${key}`) ?? ""; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""; };
  const dayOf = sql`(case when sort_at ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (sort_at::timestamptz at time zone 'Asia/Kolkata')::date end)`;
  const dateWhere = sql`${day("dateFrom") ? sql`and ${dayOf} >= ${day("dateFrom")}::date` : sql``} ${day("dateTo") ? sql`and ${dayOf} <= ${day("dateTo")}::date` : sql``}`;
  // Assigned To follows the column: Survey List / Make Reference / a Tariff Check beside Final 30% have their own people in Pending.
  const beside = tab === "history" ? {} : step === "siteSurvey" ? { ids: sql`scoped.survey_assignees`, page: sql`'site-survey'::text` }
    : step === "makeReference" ? { ids: sql`array[]::text[]`, page: sql`'make-reference'::text` }
      : step === "tariffCheck" ? { ids: sql`(case when scoped.stage <> 'tariffCheck' then scoped.tariff_assignees else scoped.assignees end)`, page: sql`'tariff-code-check'::text` }
        : {};
  const extraWhere = sql`${dateWhere} ${assignedWhere(sql, query.params.get("filter.assigned"), users, defaults, beside)}
    ${portalWhere(sql, query.params.get("filter.portal"))} ${bankBranchWhere(sql, query.params.get("filter.bankBranch"))}`;
  const page = await pageRows(sql, source, scope, CASE_FILTERS, counts, query, top, extraWhere);
  const result = present(page, (await sqlReadCases(page.ids)).map(normalizeCase), user, users, defaults);
  return { ...result, rows: await attachComments(await attachOpenIssues(await attachDocuments(result.rows)), user), filterOptions: tableFilterOptions(result.rows, CASE_FILTER_VALUES) };
}

// Cases that have an open row in Issues & Problems (a customer issue does not move the case) are marked
// `trackerIssueOpen`, so the tables can colour them. Read-only; a failure leaves the rows as they were.
async function attachOpenIssues(rows) {
  if (!rows.length) return rows;
  try {
    const found = await db()`select distinct case_id from issue_tracker
      where case_id = any(${rows.map((row) => row.id)}::text[]) and resolved_at is null and coalesce(issue_type, '') <> 'Revert'`;
    const open = new Set(found.map((row) => row.case_id));
    return rows.map((row) => (open.has(row.id) ? { ...row, trackerIssueOpen: true } : row));
  } catch (error) {
    console.error("Open issue lookup failed:", error);
    return rows;
  }
}

export async function queryLoginMisCases(user, defaults) {
  const sql = db();
  const repaired = await readRepairedCases(sql);
  const rows = await sql`
    select c.id, c.stage, c.bp_sc_number, c.customer_name,
      c.extra -> 'assignedToIds' assigned_to_ids, c.extra ->> 'assignedTo' assigned_to,
      c.extra -> 'surveyAssignedToIds' survey_ids, c.extra ->> 'surveyAssignedTo' survey_to,
      states.login_done, states.survey_done
    from cases c
    left join lateral (
      select bool_or(done) filter (where step_key = 'login' or (step_key = 'nameCheck' and c.workflow_version < 4)) login_done,
        bool_or(done) filter (where step_key = 'siteSurvey') survey_done
      from (
        select distinct on (step_key) step_key,
          coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
        from case_visits s
        where s.case_id = c.id and s.step_key in ('login', 'nameCheck', 'siteSurvey')
          and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
        order by step_key, attempt desc
      ) latest
    ) states on true
    where c.id <> all(${repaired.map((row) => row.id)}::text[])`;
  const cases = rows.map((row) => ({
    id: row.id, stage: row.stage, bpScNumber: row.bp_sc_number ?? "", customerName: row.customer_name,
    assignedToIds: row.assigned_to_ids, assignedTo: row.assigned_to,
    surveyAssignedToIds: row.survey_ids, surveyAssignedTo: row.survey_to,
    steps: {
      login: { status: row.login_done ? "done" : "" },
      siteSurvey: { status: row.survey_done ? "done" : "" },
    },
  }));
  return [...cases, ...repaired]
    .filter((row) => canSee(user, row, defaults))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(loginMisCaseSummary);
}

export function loginMisCaseSummary(row) {
  return {
    id: row.id, bpScNumber: row.bpScNumber, customerName: row.customerName, stage: row.stage,
    loginDone: row.steps?.login?.status === "done",
  };
}

// One row per case with its effective stage, assignees and the pages it is open on (sidebar numbers and the Dashboard's team table).
// `repaired` comes from loadRepaired(sql, "").
export function casePipelineSql(sql, repaired) {
  return sql`
      select c.id, c.customer_name, eff.stage, ${trackerIssueSql(sql)} tracker_issue,
        coalesce(repaired.survey_open, eff.stage not in ('done', 'lostDeal') and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false)) survey_open,
        coalesce(repaired.reference_open, ${referenceOpenSql(sql)}) reference_open,
        coalesce(repaired.tariff_open, ${tariffOpenSql(sql)}) tariff_open,
        coalesce(repaired.issue_open, case
          when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then (c.extra #>> '{_db,override,issue,open}') = 'true'
          when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then false
          else current_issue.status = 'open' end, false) issue_open,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        ${assignees(sql, "surveyAssignedToIds", "surveyAssignedTo")} survey_assignees,
        ${assignees(sql, "tariffAssignedToIds", "tariffAssignedTo")} tariff_assignees,
        (${sql.json(STEP_PAGE)}::jsonb ->> eff.stage) page_slug
      from cases c
      left join jsonb_to_recordset(${sql.json(repaired)}::jsonb) as repaired(
        id text, stage text, survey_open boolean, reference_open boolean, tariff_open boolean, issue_open boolean, step_done boolean, arrived_at text, submitted_at text
      ) on repaired.id = c.id
      cross join lateral (select coalesce(repaired.stage, c.stage) stage) eff
      left join lateral (
        select status from issues i where i.case_id = c.id order by reported_at desc, id desc limit 1
      ) current_issue on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login' or (step_key = 'nameCheck' and c.workflow_version < 4)) login_done,
          bool_or(done) filter (where step_key = 'agreementUpload') agreement_done,
          bool_or(done) filter (where step_key = 'siteSurvey') survey_done
        from (
          select distinct on (step_key) step_key,
            coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
          from case_visits s
          where s.case_id = c.id and s.step_key = any(${["login", "nameCheck", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true`;
}

// Sidebar numbers: how many records wait in the Pending tab of each page, for this user (same visibility rules and
// the same definition of "pending" as the pages themselves). { "<page slug>": number }
export async function queryPendingCounts(user, defaults) {
  const sql = db();
  const [repaired, leadRows, issueRows] = await Promise.all([
    loadRepaired(sql, ""),
    sql`
      select count(*) filter (where status = 'open' and lead_stage = 'new')::int leads,
        count(*) filter (where status = 'open' and lead_stage = any(${LEAD_STAGES}::text[]) and not coalesce(submitted, false)
          and coalesce(outcome, '') <> all(${Object.values(FOLLOW_UP_PAGES)}::text[]))::int calls,
        count(*) filter (where status = 'open' and lead_stage = any(${LEAD_STAGES}::text[]) and outcome = ${FOLLOW_UP_PAGES["call-back"]})::int callbacks,
        count(*) filter (where status = 'open' and lead_stage = any(${LEAD_STAGES}::text[]) and outcome = ${FOLLOW_UP_PAGES["visit-required"]})::int visits,
        count(*) filter (where status = 'open' and quote_status is distinct from 'sent' and bp_sc_number <> '')::int quotes
      from (
        select l.status, l.lead_stage, l.bp_sc_number, q.quote_status, l.id, l.source, l.created_by, l.outcome,
          ${submittedSql(sql)} submitted,
          ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
          case when l.lead_stage = 'new' then 'leads'
            when l.lead_stage = 'quotation' and q.quote_status is distinct from 'sent' then 'quotation'
            else 'call-tracker' end page_slug
        from leads l
        left join lateral (
          select q.extra #>> '{live,quotationStatus}' quote_status, q.extra #>> '{live,quotationSentAt}' quote_sent
          from quotation q where q.lead_id = l.id
          order by coalesce(q.extra -> 'current' = 'true'::jsonb, false) desc, q.revision desc limit 1
        ) q on true
      ) pipeline where ${visibility(sql, user, defaults, "lead")}`,
    // Issues & Problems: everyone but admin / management / the default assignee counts only their own (lib/issueAccess.js).
    (async () => {
      const mine = !canAssign(user) && !(defaults["issues-problems"] ?? []).includes(user.id);
      const name = String(user.name ?? "").trim().toLowerCase();
      return sql`select count(*)::int n from issue_tracker where resolved_at is null
        ${mine ? sql`and (lower(btrim(responsible_person)) = ${name} or lower(btrim(reported_by)) = ${name})` : sql``}`;
    })(),
  ]);
  const caseRows = await sql`
    select page_slug, (count(*) filter (where main_visible and not tracker_issue))::int pending,
      (count(*) filter (where main_visible and tracker_issue))::int pending_issue,
      count(*) filter (where survey_open and not tracker_issue)::int survey,
      count(*) filter (where survey_open and tracker_issue)::int survey_issue,
      count(*) filter (where reference_open and not tracker_issue)::int reference,
      count(*) filter (where reference_open and tracker_issue)::int reference_issue,
      count(*) filter (where tariff_open and not tracker_issue)::int tariff,
      count(*) filter (where tariff_open and tracker_issue)::int tariff_issue
    from (
     select pipeline.*, ${visibility(sql, user, defaults, "case", { reference: false, tariff: false })} main_visible
     from (
      ${casePipelineSql(sql, repaired)}
     ) pipeline
    ) visible_rows where ${visibility(sql, user, defaults, "case")}
    group by page_slug`;
  const out = { ...Object.fromEntries(Object.values(STEP_PAGE).map((slug) => [slug, 0])), leads: leadRows[0].leads, "call-tracker": leadRows[0].calls, "call-back": leadRows[0].callbacks, "visit-required": leadRows[0].visits, quotation: leadRows[0].quotes, "issues-problems": issueRows[0].n };
  let survey = 0;
  let reference = 0;
  let tariff = 0;
  let surveyIssue = 0;
  let referenceIssue = 0;
  const onIssue = {}; // cases of each page that are on an open issue: shown as "10/5" (the 5 is not in the number 10)
  const addIssue = (slug, n) => { if (n) onIssue[slug] = (onIssue[slug] ?? 0) + n; };
  for (const r of caseRows) {
    survey += r.survey;
    surveyIssue += r.survey_issue;
    reference += r.reference;
    referenceIssue += r.reference_issue;
    tariff += r.tariff;
    addIssue("tariff-code-check", r.tariff_issue);
    // Site Survey waits on "survey open", not on the case stage (see queryCasePage).
    if (r.page_slug && r.page_slug !== "site-survey") { out[r.page_slug] = r.pending; addIssue(r.page_slug, r.pending_issue); }
  }
  addIssue("site-survey", surveyIssue);
  addIssue("make-reference", referenceIssue);
  for (const [slug, n] of Object.entries(onIssue)) out[`${slug}~issues`] = n;
  out["site-survey"] = survey;
  out["tariff-code-check"] = (out["tariff-code-check"] ?? 0) + tariff; // Tariff Check beside Final 30% (see tariffOpenSql)
  out["make-reference"] = reference; // Make Reference waits on "reference open", not on the case stage (see queryCasePage)
  return out;
}

// Dashboard queries project the fields used for counts, priorities and balances.
async function readDashboardLeads(sql, user, defaults) {
  const canReadLeadPages = canAssign(user) || LEAD_PAGES.some((page) => canAccessPage(user, page));
  const keys = ["id", "status", "leadStage", "temperature", "nextFollowUp", "quotationStatus",
    "customerName", "mobile", "createdBy", "bpScNumber", "source", "assignedTo", "assignedToIds"];
  const fields = leadFields(sql, sql`jsonb_build_object(
    'id', l.id, 'status', l.status, 'leadStage', l.lead_stage, 'temperature', l.temperature,
    'nextFollowUp', coalesce(to_char(l.planned_date at time zone 'UTC' + interval '330 minutes', 'YYYY-MM-DD"T"HH24:MI'), ''),
    'customerName', coalesce(l.customer_name, ''), 'mobile', coalesce(l.mobile, ''),
    'createdBy', coalesce(l.created_by, ''), 'bpScNumber', l.bp_sc_number, 'source', coalesce(l.source, ''),
    'assignedTo', l.extra -> 'assignedTo', 'assignedToIds', l.extra -> 'assignedToIds'
  ) || ${jsonFields(sql, sql`l.extra`, ["quotationStatus"])}`, keys);
  const [{ leads }] = await sql`
    select coalesce(jsonb_agg(${fields} order by l.id), '[]'::jsonb) leads
    from leads l
    left join lateral (
      select q.extra -> 'live' live from quotation q where q.lead_id = l.id
      order by case when q.extra -> 'current' = 'true'::jsonb then q.revision end nulls last, q.revision desc limit 1
    ) q on true
    where ${canReadLeadPages} or left(coalesce(l.extra #>> '{_db,override,id}', q.live ->> 'id', l.id), 2) <> 'L-'`;
  // The Field Visit submitter rule belongs to the lead pages only, so the dashboard counts do not use it.
  return leads.filter((lead) => canSee(user, lead, defaults, { fieldVisit: false })).map(slimLead);
}

async function readDashboardRepairs(sql, user, defaults) {
  const all = canAssign(user);
  const candidates = await readRepairWorkflow(sql, "", all ? { dashboard: true } : { visibilityOnly: true });
  const ids = candidates.map((row) => row.id);
  if (all) return { ids, rows: candidates };
  const caseIds = candidates.filter((row) => canSee(user, row, defaults)).map((row) => row.id);
  return { ids, rows: caseIds.length ? await readRepairWorkflow(sql, "", { dashboard: true, caseIds }) : [] };
}

export async function queryDashboard(user, defaults, tat) {
  const sql = db();
  const tatSteps = [...new Set([...ALL_STEPS, ...Object.keys(tat?.steps ?? {})])].filter((step) => hasTat(step, tat));
  const [{ ids: repairedIds, rows: normalized }, leads] = await Promise.all([
    readDashboardRepairs(sql, user, defaults), readDashboardLeads(sql, user, defaults),
  ]);
  const [{ cases }] = await sql`
    with visible as materialized (select * from (
      select c.id, c.customer_name, c.workflow_version, c.preferred_payment_mode, c.stage,
        c.stage not in ('done', 'lostDeal') and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false) survey_open,
        ${referenceOpenSql(sql)} reference_open,
        ${tariffOpenSql(sql)} tariff_open,
        coalesce(case
          when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then (c.extra #>> '{_db,override,issue,open}') = 'true'
          when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then false
          else current_issue.status = 'open' end, false) issue_open,
        current_issue.issue_type, current_issue.from_label,
        to_char(current_issue.reported_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') issue_reported_at,
        cur.held, cur.submitted_at held_at, sched.planned, sched.arrived, pay.mode pay_mode,
        c.state, c.deal_amount, bal.total_amount bal_total, bal.amount_received bal_received, bal.remaining_balance bal_remaining, bal.found bal_found,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        ${assignees(sql, "surveyAssignedToIds", "surveyAssignedTo")} survey_assignees,
        ${assignees(sql, "tariffAssignedToIds", "tariffAssignedTo")} tariff_assignees,
        (${sql.json(STEP_PAGE)}::jsonb ->> c.stage) page_slug
      from cases c
      left join lateral (
        select status, details, issue_type, from_label, reported_at from issues i
        where i.case_id = c.id order by reported_at desc, id desc limit 1
      ) current_issue on true
      left join lateral (
        select coalesce(s.extra #>> '{_db,status}' = 'hold', s.actual_date is null and s.hold_reason is not null) held,
          case when coalesce(s.extra -> '_db', '{}'::jsonb) ? 'submittedAt' then s.extra #>> '{_db,submittedAt}'
            else coalesce(to_char(s.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
              to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) end submitted_at
        from case_visits s
        where s.case_id = c.id and s.step_key = c.stage
          and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
        order by s.attempt desc limit 1
      ) cur on true
      left join lateral (
        select coalesce(s.extra #>> '{_db,planned}', to_char(s.planned_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) planned,
          coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) arrived
        from case_visits s where s.case_id = c.id and s.step_key = c.stage and not coalesce(s.extra -> '_db', '{}'::jsonb) ? 'noSchedule'
        order by s.attempt desc limit 1
      ) sched on true
      left join lateral (
        select d.payment_mode mode from payment_work_start d
        where d.case_id = c.id
          and (d.submitted_by is not null or d.extra #> '{_db,sub}' = 'true'::jsonb)
        order by d.attempt desc limit 1
      ) pay on true
      left join lateral (
        select true found, b.total_amount, b.amount_received, b.remaining_balance
        from balance_clearance b
        where b.case_id = c.id
          and (b.submitted_by is not null or b.extra #> '{_db,sub}' = 'true'::jsonb)
        order by b.attempt desc limit 1
      ) bal on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login' or (step_key = 'nameCheck' and c.workflow_version < 4)) login_done,
          bool_or(done) filter (where step_key = 'agreementUpload') agreement_done,
          bool_or(done) filter (where step_key = 'siteSurvey') survey_done
        from (
          select distinct on (step_key) step_key,
            coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
          from case_visits s
          where s.case_id = c.id and s.step_key = any(${["login", "nameCheck", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true
      where c.id <> all(${repairedIds}::text[])
    ) pipeline where ${visibility(sql, user, defaults, "case")}),
    numbered as (
      select visible.*, row_number() over () position,
        stage <> 'done' and stage = any(${tatSteps}::text[]) and nullif(planned, '') is not null has_tat,
        coalesce(nullif(pay_mode, ''), preferred_payment_mode) payment_mode
      from visible
    ), classified as materialized (
      select numbered.*,
        coalesce(bal_found, false) or (stage <> 'done' and (issue_open or coalesce(held, false) or has_tat)) needs_details
      from numbered
    ), case_data as (
      select position, jsonb_build_array(stage, workflow_version, payment_mode, state, 1,
        jsonb_build_array(id, customer_name, held, held_at,
          case when has_tat then planned end, case when has_tat then arrived end,
          case when issue_open then jsonb_build_array(issue_type, from_label, issue_reported_at) end,
          case when bal_found then jsonb_build_array(bal_total, bal_received, bal_remaining, deal_amount) end)) data
      from classified where needs_details
      union all
      select min(position), jsonb_build_array(stage, workflow_version, payment_mode, state, count(*))
      from classified where not needs_details group by stage, workflow_version, payment_mode, state
    )
    select coalesce(jsonb_agg(data order by position), '[]'::jsonb) cases from case_data`;
  const light = cases.map(([stage, workflowVersion, preferredPaymentMode, state, count, details]) => {
    if (!details) return { stage, workflowVersion, preferredPaymentMode, state, count };
    const [id, customerName, held, heldAt, planned, arrived, issue, balance] = details;
    const [totalAmount, amountReceived, remainingBalance, dealAmount] = balance ?? [];
    return slimCaseParts({
      id, customerName, stage, workflowVersion, preferredPaymentMode, held: held === true, heldAt, planned, arrived, state,
      balance: balance ? balanceOf({ totalAmount, amountReceived, remainingBalance }, Number(dealAmount) || 0) : null,
      issue: issue ? { open: true, type: issue[0], fromLabel: issue[1], reportedAt: issue[2] } : null,
    });
  });
  const repairedRows = normalized.filter((c) => canSee(user, c, defaults));
  return { leads, cases: [...light, ...repairedRows.map(slimCase)] };
}
