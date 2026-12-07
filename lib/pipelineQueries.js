import { db } from "@/lib/pg";
import { canAccessPage, GRANTABLE_PAGES, STEP_PAGE } from "@/lib/access";
import { canAssign, canSee, withAssignees } from "@/lib/assign";
import { LEAD_STAGES } from "@/lib/leadConstants";
import { sqlReadCases, sqlReadLeads } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";
import { surveyOpen } from "@/lib/workflow";
import { RECENT_LIMIT, balanceOf, caseActivity, newestActivity, slimCase, slimCaseParts, slimLead } from "@/lib/dashboardData";

const LEAD_PAGES = ["leads", "call-tracker", "quotation"];
const LEAD_FILTERS = { bp: "bp_sc_number", customer: "customer_name", source: "source", brand: "brand" };
const CASE_FILTERS = { bp: "bp_sc_number", customer: "customer_name" };
const LEAD_FILTER_VALUES = { bp: (row) => row.bpScNumber, customer: (row) => row.customerName, source: (row) => row.source, brand: (row) => row.brand };
const CASE_FILTER_VALUES = { bp: (row) => row.bpScNumber, customer: (row) => row.customerName };

function currentFilterOptions(rows, fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, get]) => [
    key,
    [...new Set(rows.map((row) => String(get(row) ?? "")).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  ]));
}

function visibility(sql, user, defaults, kind) {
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
  return sql`(
    (case when cardinality(assignees) > 0 then ${own(sql`assignees`)} or (${activeMain})
      when page_slug = any(${hasDefaults}::text[]) then page_slug = any(${defaultForMe}::text[])
      else (${fallback}) end)
    ${survey})`;
}

function assignees(sql, arrayKey, singleKey) {
  return sql`case when jsonb_typeof(extra -> ${arrayKey}) = 'array'
    and extra -> ${arrayKey} <> '[]'::jsonb
    then array(select jsonb_array_elements_text(extra -> ${arrayKey}))
    else array_remove(array[nullif(extra ->> ${singleKey}, '')], null) end`;
}

async function pageRows(sql, source, scope, filterColumns, counts, query) {
  const filters = Object.entries(filterColumns).map(([key, column]) => {
    const value = query.params.get(`filter.${key}`);
    return value ? sql`and ${sql(column)} = ${value}` : sql``;
  });
  const words = query.query.toLowerCase().split(/\s+/).filter(Boolean);
  const optionColumn = filterColumns[query.params.get("optionField")];
  const optionQuery = (query.params.get("optionQ") || "").trim().toLowerCase();
  const optionFilter = optionColumn && optionQuery
    ? sql`and strpos(lower(${sql(optionColumn)}), ${optionQuery}) > 0`
    : sql``;
  const [{ total, page, ids, counts: tabCounts }] = await sql`
    with visible as materialized (${source}),
    scoped as materialized (select * from visible where ${scope}),
    filtered as materialized (
      select id, sort_at from scoped
      where true ${filters} ${optionFilter}
      and not exists (select 1 from unnest(${words}::text[]) as word where strpos(search_text, word) = 0)
    ), totals as (
      select count(*)::int total,
        least(${query.page}::numeric, greatest(1, ceil(count(*)::numeric / ${query.pageSize}::int)))::int page
      from filtered
    )
    select total, page,
      array(select id from filtered order by sort_at desc nulls last, id
        limit ${query.pageSize} offset ((page::bigint - 1) * ${query.pageSize})) ids,
      (select jsonb_build_object(${counts}) from visible) counts
    from totals`;
  return { ids, total, page, pageSize: query.pageSize, pages: Math.max(1, Math.ceil(total / query.pageSize)), counts: tabCounts };
}

function present(page, rows, user, users, defaults) {
  const { ids, ...result } = page;
  const byId = new Map(rows.map((row) => [row.id, row]));
  return { ...result, rows: ids.map((id) => byId.get(id)).filter((row) => row && canSee(user, row, defaults))
    .map((row) => withAssignees(row, users, defaults)) };
}

export async function queryLeadPage(query, user, users, defaults) {
  const sql = db();
  const view = query.params.get("view") || "leads";
  const tab = query.params.get("tab") || (view === "leads" ? "open" : "pending");
  const leadStatus = (status) => sql`status = ${status} and (${status} <> 'open' or lead_stage = 'new')`;
  const calls = sql`status = 'open' and lead_stage = any(${LEAD_STAGES}::text[])`;
  const pending = sql`status = 'open' and quote_status is distinct from 'sent' and bp_sc_number <> ''`;
  const history = sql`nullif(quote_status, '') is not null and nullif(quote_created, '') is not null`;
  const scope = view === "leads" ? leadStatus(tab) : view === "call-tracker" ? calls
    : view === "quotation" ? (tab === "history" ? history : pending) : sql`true`;
  const counts = view === "leads"
    ? sql`'open', count(*) filter (where ${leadStatus("open")}), 'converted', count(*) filter (where ${leadStatus("converted")}), 'lost', count(*) filter (where ${leadStatus("lost")})`
    : view === "quotation" ? sql`'pending', count(*) filter (where ${pending}), 'history', count(*) filter (where ${history})`
      : sql`'pending', count(*) filter (where ${scope})`;
  const search = query.query ? sql`lower(concat_ws(' ', id, bp_sc_number, customer_name, mobile, village, email, address,
    source, brand, agent, state, branch, dealer, liaisoning, route, product_code, remark, outcome, lost_reason, status,
    deal_amount, kw_wanted, quotation_reference, q.number, converted_case_id,
    (select string_agg(concat_ws(' ', t.remark, t.by_user, t.visit_by, t.response, t.contact_type), ' ')
       from call_tracker t where t.lead_id = l.id)))` : sql`''`;
  const source = sql`
    select * from (
      select l.id, l.bp_sc_number, l.customer_name, l.source, l.brand, l.status, l.lead_stage,
        q.quote_status, q.quote_created, ${search} search_text,
        ${tab === "history"
          ? sql`coalesce(nullif(q.quote_created, ''), nullif(q.quote_sent, ''), to_char(coalesce(l.updated_at, l.timestamp) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))`
          : sql`coalesce(l.updated_at, l.timestamp)`} sort_at,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        case when l.lead_stage = 'new' then 'leads'
          when l.lead_stage = 'quotation' and q.quote_status is distinct from 'sent' then 'quotation'
          else 'call-tracker' end page_slug
      from leads l
      left join lateral (
        select q.extra #>> '{live,quotationStatus}' quote_status,
          q.extra #>> '{live,quotationCreatedAt}' quote_created,
          q.extra #>> '{live,quotationSentAt}' quote_sent, q.number
        from quotation q where q.lead_id = l.id
        order by coalesce(q.extra -> 'current' = 'true'::jsonb, false) desc, q.revision desc limit 1
      ) q on true
    ) pipeline where ${visibility(sql, user, defaults, "lead")}`;
  const page = await pageRows(sql, source, scope, LEAD_FILTERS, counts, query);
  const result = present(page, await sqlReadLeads(page.ids), user, users, defaults);
  return { ...result, filterOptions: currentFilterOptions(result.rows, LEAD_FILTER_VALUES) };
}

// Older cases at the few stages repaired by normalizeCase need the same interpretation in every API
// (the case pages and the sidebar counts).
async function repairedIds(sql) {
  const repairs = await sql`
    select id from cases c where stage in ('login', 'nameCheck', 'siteSurvey', 'cash')
      or (stage = 'done' and workflow_version >= 2 and
          (workflow_version < 3 or not exists (
            select 1 from case_steps s where s.case_id = c.id and s.step_key = 'warranty' and s.actual_date is not null
          )))`;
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

async function loadRepaired(sql, step) {
  return (await readRepairedCases(sql)).map((c) => ({
    id: c.id, stage: c.stage, survey_open: surveyOpen(c), issue_open: Boolean(c.issue?.open),
    step_done: c.steps?.[step]?.status === "done", arrived_at: c.schedule?.[step]?.timestamp || c.timestamp,
    submitted_at: c.steps?.[step]?.submittedAt || "",
  }));
}

export async function queryCasePage(query, user, users, defaults) {
  const sql = db();
  const step = query.params.get("step") || "";
  const tab = query.params.get("tab") || "pending";
  const issueTabs = query.params.get("issueTabs") === "1";
  const waiting = step === "siteSurvey" ? sql`survey_open` : sql`stage = ${step}`;
  const showingIssue = issueTabs ? sql`stage = ${step} and issue_open` : sql`false`;
  const pending = sql`${waiting} and ${issueTabs ? sql`not issue_open` : sql`true`}`;
  const issues = issueTabs ? sql`${waiting} and issue_open` : sql`false`;
  // Login Hold sends the case to Document Receive, so Login's History also lists it (sent back) while it is elsewhere.
  const history = step === "login"
    ? sql`(step_done or (step_held and stage <> ${step})) and not (${showingIssue})`
    : sql`step_done and not (${showingIssue})`;
  const scope = tab === "history" ? history : tab === "issues" ? issues : pending;
  const counts = sql`'pending', count(*) filter (where ${pending}), 'issues', count(*) filter (where ${issues}),
    'history', count(*) filter (where ${history})`;
  const search = query.query ? sql`lower(concat_ws(' ', c.id, c.bp_sc_number, c.customer_name, c.mobile, c.village,
    c.email, c.address, c.state, c.branch, c.dealer, c.liaisoning, c.route, c.product_code, c.brand, c.field_staff,
    c.lead_source, c.deal_amount, c.kw_wanted, current_issue.details, current_issue.issue_type,
    (select string_agg(concat_ws(' ', s.remark, s.submitted_by, s.hold_reason), ' ')
       from case_steps s where s.case_id = c.id)))` : sql`''`;
  const repaired = await loadRepaired(sql, step);
  const source = sql`
    select * from (
      select c.id, c.bp_sc_number, c.customer_name, eff.stage,
        coalesce(repaired.survey_open, eff.stage <> 'done' and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false)) survey_open,
        coalesce(repaired.issue_open, case
          when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then (c.extra #>> '{_db,override,issue,open}') = 'true'
          when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then false
          else current_issue.status = 'open' end, false) issue_open,
        coalesce(repaired.step_done, states.step_done, false) step_done,
        coalesce(states.step_held, false) step_held,
        ${search} search_text,
        ${tab === "history"
          ? sql`nullif(coalesce(repaired.submitted_at, states.submitted_at), '')`
          : sql`coalesce(repaired.arrived_at, timing.ts, to_char(c.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))`} sort_at,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        ${assignees(sql, "surveyAssignedToIds", "surveyAssignedTo")} survey_assignees,
        (${sql.json(STEP_PAGE)}::jsonb ->> eff.stage) page_slug
      from cases c
      left join jsonb_to_recordset(${sql.json(repaired)}::jsonb) as repaired(
        id text, stage text, survey_open boolean, issue_open boolean, step_done boolean, arrived_at text, submitted_at text
      ) on repaired.id = c.id
      cross join lateral (select coalesce(repaired.stage, c.stage) stage) eff
      left join lateral (
        select status, details, issue_type from issues i where i.case_id = c.id order by reported_at desc, id desc limit 1
      ) current_issue on true
      left join lateral (
        select coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) ts
        from case_steps s where s.case_id = c.id and s.step_key = ${step} order by attempt desc limit 1
      ) timing on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login') login_done,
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
          from case_steps s
          where s.case_id = c.id and s.step_key = any(${[step, "login", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true
    ) pipeline where ${visibility(sql, user, defaults, "case")}`;
  const page = await pageRows(sql, source, scope, CASE_FILTERS, counts, query);
  const result = present(page, (await sqlReadCases(page.ids)).map(normalizeCase), user, users, defaults);
  return { ...result, filterOptions: currentFilterOptions(result.rows, CASE_FILTER_VALUES) };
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
      select bool_or(done) filter (where step_key = 'login') login_done,
        bool_or(done) filter (where step_key = 'siteSurvey') survey_done
      from (
        select distinct on (step_key) step_key,
          coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
        from case_steps s
        where s.case_id = c.id and s.step_key in ('login', 'siteSurvey')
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

// Sidebar numbers: how many records wait in the Pending tab of each page, for this user (same visibility rules and
// the same definition of "pending" as the pages themselves). { "<page slug>": number }
export async function queryPendingCounts(user, defaults) {
  const sql = db();
  const [repaired, leadRows, issueRows] = await Promise.all([
    loadRepaired(sql, ""),
    sql`
      select count(*) filter (where status = 'open' and lead_stage = 'new')::int leads,
        count(*) filter (where status = 'open' and lead_stage = any(${LEAD_STAGES}::text[]))::int calls,
        count(*) filter (where status = 'open' and quote_status is distinct from 'sent' and bp_sc_number <> '')::int quotes
      from (
        select l.status, l.lead_stage, l.bp_sc_number, q.quote_status, l.id,
          ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
          case when l.lead_stage = 'new' then 'leads'
            when l.lead_stage = 'quotation' and q.quote_status is distinct from 'sent' then 'quotation'
            else 'call-tracker' end page_slug
        from leads l
        left join lateral (
          select q.extra #>> '{live,quotationStatus}' quote_status
          from quotation q where q.lead_id = l.id
          order by coalesce(q.extra -> 'current' = 'true'::jsonb, false) desc, q.revision desc limit 1
        ) q on true
      ) pipeline where ${visibility(sql, user, defaults, "lead")}`,
    sql`select count(*)::int n from issue_tracker where resolved_at is null`,
  ]);
  const caseRows = await sql`
    select page_slug, count(*) filter (where stage <> 'documentReceive' or not issue_open)::int pending,
      count(*) filter (where survey_open)::int survey
    from (
      select eff.stage,
        coalesce(repaired.survey_open, eff.stage <> 'done' and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false)) survey_open,
        coalesce(repaired.issue_open, case
          when coalesce(c.extra #> '{_db,override}', '{}'::jsonb) ? 'issue' then (c.extra #>> '{_db,override,issue,open}') = 'true'
          when coalesce(c.extra #> '{_db,absent}', '[]'::jsonb) ? 'issue' then false
          else current_issue.status = 'open' end, false) issue_open,
        ${assignees(sql, "assignedToIds", "assignedTo")} assignees,
        ${assignees(sql, "surveyAssignedToIds", "surveyAssignedTo")} survey_assignees,
        (${sql.json(STEP_PAGE)}::jsonb ->> eff.stage) page_slug
      from cases c
      left join jsonb_to_recordset(${sql.json(repaired)}::jsonb) as repaired(
        id text, stage text, survey_open boolean, issue_open boolean, step_done boolean, arrived_at text, submitted_at text
      ) on repaired.id = c.id
      cross join lateral (select coalesce(repaired.stage, c.stage) stage) eff
      left join lateral (
        select status from issues i where i.case_id = c.id order by reported_at desc, id desc limit 1
      ) current_issue on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login') login_done,
          bool_or(done) filter (where step_key = 'agreementUpload') agreement_done,
          bool_or(done) filter (where step_key = 'siteSurvey') survey_done
        from (
          select distinct on (step_key) step_key,
            coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
          from case_steps s
          where s.case_id = c.id and s.step_key = any(${["login", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true
    ) pipeline where ${visibility(sql, user, defaults, "case")}
    group by page_slug`;
  const out = { ...Object.fromEntries(Object.values(STEP_PAGE).map((slug) => [slug, 0])), leads: leadRows[0].leads, "call-tracker": leadRows[0].calls, quotation: leadRows[0].quotes, "issues-problems": issueRows[0].n };
  let survey = 0;
  for (const r of caseRows) {
    survey += r.survey;
    // Site Survey waits on "survey open", not on the case stage (see queryCasePage).
    if (r.page_slug && r.page_slug !== "site-survey") out[r.page_slug] = r.pending;
  }
  out["site-survey"] = survey;
  return out;
}

// Dashboard: the slice of every visible lead and case that the page counts (see lib/dashboardData.js), without
// loading whole records. Cases at the few stages repaired by normalizeCase are read in full (there are only a few);
// all others come from one light query with the same visibility rules as the pages.
export async function queryDashboard(user, defaults) {
  const sql = db();
  const normalized = await readRepairedCases(sql);
  const repaired = normalized.map((row) => row.id);
  const leadsPromise = sqlReadLeads().then((rows) => rows.filter((lead) => canSee(user, lead, defaults)).map(slimLead));
  const rows = await sql`
    select * from (
      select c.id, c.customer_name, c.workflow_version, c.preferred_payment_mode, c.stage,
        c.stage <> 'done' and coalesce(states.login_done, false)
          and not coalesce(states.survey_done, false) survey_open,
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
        from case_steps s
        where s.case_id = c.id and s.step_key = c.stage
          and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
        order by s.attempt desc limit 1
      ) cur on true
      left join lateral (
        select coalesce(s.extra #>> '{_db,planned}', to_char(s.planned_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) planned,
          coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) arrived
        from case_steps s where s.case_id = c.id and s.step_key = c.stage and not coalesce(s.extra -> '_db', '{}'::jsonb) ? 'noSchedule'
        order by s.attempt desc limit 1
      ) sched on true
      left join lateral (
        select d.payment_mode mode from case_steps s join payment_work_start d on d.case_step_id = s.id
        where s.case_id = c.id and s.step_key = 'paymentWorkStart'
          and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
        order by s.attempt desc limit 1
      ) pay on true
      left join lateral (
        select true found, b.total_amount, b.amount_received, b.remaining_balance
        from case_steps s join balance_clearance b on b.case_step_id = s.id
        where s.case_id = c.id and s.step_key = 'balanceClearance'
          and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
        order by s.attempt desc limit 1
      ) bal on true
      left join lateral (
        select bool_or(done) filter (where step_key = 'login') login_done,
          bool_or(done) filter (where step_key = 'agreementUpload') agreement_done,
          bool_or(done) filter (where step_key = 'siteSurvey') survey_done
        from (
          select distinct on (step_key) step_key,
            coalesce(s.extra #>> '{_db,status}' = 'done', s.actual_date is not null) done
          from case_steps s
          where s.case_id = c.id and s.step_key = any(${["login", "agreementUpload", "siteSurvey"]}::text[])
            and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
          order by step_key, attempt desc
        ) latest
      ) states on true
      where c.id <> all(${repaired}::text[])
    ) pipeline where ${visibility(sql, user, defaults, "case")}`;
  const light = rows.map((r) => slimCaseParts({
    id: r.id, customerName: r.customer_name, stage: r.stage, workflowVersion: r.workflow_version,
    preferredPaymentMode: r.preferred_payment_mode, payMode: r.pay_mode, held: r.held === true, heldAt: r.held_at,
    planned: r.planned, arrived: r.arrived, state: r.state,
    balance: r.bal_found ? balanceOf({ totalAmount: r.bal_total ?? undefined, amountReceived: r.bal_received ?? undefined, remainingBalance: r.bal_remaining ?? undefined }, Number(r.deal_amount) || 0) : null,
    issue: r.issue_open ? { open: true, type: r.issue_type, fromLabel: r.from_label, reportedAt: r.issue_reported_at } : null,
  }));
  const names = new Map(rows.map((r) => [r.id, r.customer_name]));
  const ids = rows.map((r) => r.id);
  // Newest submitted page of each visible case (only a handful are shown).
  const submissions = ids.length ? await sql`
    select * from (
      select distinct on (s.case_id, s.step_key) s.case_id, s.step_key,
        coalesce(s.extra #>> '{_db,status}' = 'hold', s.actual_date is null and s.hold_reason is not null) held,
        s.submitted_by,
        case when coalesce(s.extra -> '_db', '{}'::jsonb) ? 'submittedAt' then s.extra #>> '{_db,submittedAt}'
          else coalesce(to_char(s.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
            to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) end submitted_at
      from case_steps s
      where s.case_id = any(${ids}::text[])
        and (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
      order by s.case_id, s.step_key, s.attempt desc
    ) latest order by submitted_at desc nulls last limit ${RECENT_LIMIT}` : [];
  const leads = await leadsPromise;
  const repairedRows = normalized.filter((c) => canSee(user, c, defaults));
  const activity = [
    ...submissions.filter((r) => r.submitted_at).map((r) => ({ caseId: r.case_id, customerName: names.get(r.case_id), step: r.step_key, status: r.held ? "hold" : "done", by: r.submitted_by, at: r.submitted_at })),
    ...repairedRows.flatMap(caseActivity),
  ];
  return { leads, cases: [...light, ...repairedRows.map(slimCase)], caseActivity: newestActivity(activity) };
}
