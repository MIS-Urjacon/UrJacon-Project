// The two tabs of the Dashboard: Deals (process steps) and Leads. Per person: what is pending with them now and what they did in
// the chosen period. Read-only.
//  - Pending belongs to the people the "Assigned To" column shows: the explicit assignees, else the default assignees of the page.
//    Work shared by two people counts for both, so the rows can add up to more than the total.
//  - Completed belongs to the person who submitted it (the record keeps their name).
//  - Late / on time is the History tab's Delay (scheduleTiming): only a page with a TAT rule (Settings > TAT) can be late.
//  - Admin, PC and management see everyone; anybody else sees only their own work.
import { db } from "@/lib/pg";
import { canAccessPage, STEP_PAGE } from "@/lib/access";
import { canAssign } from "@/lib/assign";
import { FOLLOW_UP_PAGES } from "@/lib/leadConstants";
import { assignees, casePipelineSql, loadRepaired, submittedSql } from "@/lib/pipelineQueries";
import { indiaDay } from "@/lib/dashboardPeriod";
import { scheduleTiming } from "@/lib/tatTiming";
import { ALL_STEPS, hasTat, STAGE_LABEL, tatFor } from "@/lib/workflow";

// Names written by imports and automatic updates, not by a person.
const SYSTEM_NAMES = ["Sheet migration", "Sheet sync", "MIS Auto Update"];
const LEAD_PAGES = ["leads", "call-tracker", "quotation"];
const ATTENTION_SHOWN = 8;

const nameKey = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export function dashboardTabs(user) {
  return {
    deals: Object.values(STEP_PAGE).some((slug) => canAccessPage(user, slug)),
    leads: LEAD_PAGES.some((slug) => canAccessPage(user, slug)),
    runo: LEAD_PAGES.some((slug) => canAccessPage(user, slug)), // Runo calls: the people who work on leads
  };
}

// The table's people. Records keep only a name, so two users with one name share one row (`sameName` says how many).
function peopleTable(users, empty) {
  const rows = new Map();
  const byId = new Map(users.map((user) => [user.id, user]));
  function row(name) {
    const key = nameKey(name);
    if (!rows.has(key)) {
      const same = users.filter((user) => nameKey(user.name) === key);
      rows.set(key, { name: same[0]?.name.trim() ?? String(name).trim(), active: same.some((user) => user.active), sameName: same.length, ...empty() });
    }
    return rows.get(key);
  }
  return {
    row,
    // One row per person even when the ids are two users of the same name.
    ofIds: (ids) => [...new Set(ids.map((id) => byId.get(id)?.name).filter(Boolean).map(row))],
    all: () => [...rows.values()],
  };
}

const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const older = (a, b) => (!a ? b : !b ? a : a < b ? a : b);

// Counters of one person, one page, or one person on one page.
const workCounter = () => ({ pending: 0, overdue: 0, hold: 0, oldest: null, completed: 0, onTime: 0, delayed: 0, noTat: 0, times: [], delays: [] });

function addPending(counter, task) {
  counter.pending += 1;
  if (task.overdue) counter.overdue += 1;
  if (task.held) counter.hold += 1;
  counter.oldest = older(counter.oldest, task.arrived);
}

function addCompleted(counter, visit) {
  counter.completed += 1;
  if (visit.status === "late") { counter.delayed += 1; counter.delays.push(visit.delayMs); }
  else if (visit.status === "none") counter.noTat += 1;
  else counter.onTime += 1;
  if (visit.took !== null) counter.times.push(visit.took);
}

function closeCounter({ times, delays, ...counter }) {
  return { ...counter, typicalMs: median(times), averageDelayMs: delays.length ? delays.reduce((sum, ms) => sum + ms, 0) / delays.length : null };
}

export async function queryDealsTab(user, users, defaults, tat, range, now = Date.now()) {
  const sql = db();
  const all = canAssign(user);
  const repaired = await loadRepaired(sql, "");
  const [taskRows, visitRows] = await Promise.all([
    // Every page a case is waiting on: its own page, and Survey List / Make Reference / Tariff Check while they run beside it.
    sql`
      with pipeline as materialized (${casePipelineSql(sql, repaired)})
      select p.id, p.customer_name customer, w.step, w.ids, p.tracker_issue on_issue, visit.arrived, coalesce(visit.held, false) held
      from pipeline p
      cross join lateral (values
        (p.stage, p.assignees, p.page_slug is not null and p.stage <> 'siteSurvey'),
        ('siteSurvey', p.survey_assignees, p.survey_open),
        ('makeReference', '{}'::text[], p.reference_open),
        ('tariffCheck', p.tariff_assignees, p.tariff_open)
      ) w(step, ids, waiting)
      left join lateral (
        select coalesce(s.extra #>> '{_db,ts}', to_char(s.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) arrived,
          (s.submitted_by is not null or s.extra #> '{_db,sub}' = 'true'::jsonb)
            and coalesce(s.extra #>> '{_db,status}' = 'hold', s.actual_date is null and s.hold_reason is not null) held
        from case_visits s where s.case_id = p.id and s.step_key = w.step
        order by s.attempt desc limit 1
      ) visit on true
      where w.waiting`,
    sql`
      select v.step_key step, v.submitted_by by_name,
        coalesce(v.extra #>> '{_db,ts}', to_char(v.timestamp at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) arrived,
        coalesce(v.extra #>> '{_db,planned}', to_char(v.planned_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) planned,
        to_char(v.actual_date at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') done
      from case_visits v
      where v.actual_date >= ${range.chartFrom} and nullif(btrim(v.submitted_by), '') is not null`,
  ]);

  const tasks = taskRows.map((row) => {
    const slug = STEP_PAGE[row.step];
    const timing = scheduleTiming({ timestamp: row.arrived }, row.step, tat, now);
    const ids = row.ids.length ? row.ids : defaults[slug] ?? [];
    return { ...row, slug, ids, planned: timing.planned, overdue: timing.status === "late", lateMs: timing.delayMs ?? 0 };
  }).filter((task) => all || task.ids.includes(user.id));
  // A case on an open issue is worked on from Issues & Problems, not from its page (the sidebar numbers leave it out too).
  const open = tasks.filter((task) => !task.on_issue);

  const mine = nameKey(user.name);
  const visits = visitRows.filter((row) => !SYSTEM_NAMES.includes(row.by_name.trim()) && (all || nameKey(row.by_name) === mine)).map((row) => {
    const timing = scheduleTiming({ timestamp: row.arrived, plannedDate: row.planned, actualDate: row.done }, row.step, tat, now);
    const took = Date.parse(row.done) - Date.parse(row.arrived);
    return { ...row, status: timing.status, delayMs: timing.delayMs, took: took >= 0 ? took : null };
  });
  const completed = visits.filter((visit) => visit.done >= range.from);

  const people = peopleTable(users, () => ({ work: workCounter(), pages: new Map() }));
  const pages = new Map();
  const at = (map, step) => map.get(step) ?? map.set(step, workCounter()).get(step);
  const total = workCounter();
  let unassigned = 0;
  for (const task of open) {
    addPending(total, task);
    addPending(at(pages, task.step), task);
    const owners = people.ofIds(all ? task.ids : [user.id]);
    if (!owners.length) unassigned += 1;
    for (const owner of owners) { addPending(owner.work, task); addPending(at(owner.pages, task.step), task); }
  }
  for (const visit of completed) {
    addCompleted(total, visit);
    addCompleted(at(pages, visit.step), visit);
    const owner = people.row(visit.by_name);
    addCompleted(owner.work, visit);
    addCompleted(at(owner.pages, visit.step), visit);
  }

  const order = new Map(ALL_STEPS.map((step, index) => [step, index]));
  const pageRows = (map) => [...map].sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99))
    .map(([step, counter]) => ({ step, label: STAGE_LABEL[step] ?? step, slug: STEP_PAGE[step] ?? "", tat: hasTat(step, tat), ...closeCounter(counter) }));
  const perDay = new Map(range.days.map((day) => [day, 0]));
  for (const visit of visits) { const day = indiaDay(visit.done); if (perDay.has(day)) perDay.set(day, perDay.get(day) + 1); }

  const attention = open.filter((task) => task.overdue || task.held)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.lateMs - a.lateMs || String(a.arrived).localeCompare(String(b.arrived)));
  const namesOf = (ids) => ids.map((id) => users.find((item) => item.id === id)?.name.trim()).filter(Boolean).join(", ");

  return {
    total: { ...closeCounter(total), onIssue: new Set(tasks.filter((task) => task.on_issue).map((task) => task.id)).size, unassigned },
    people: people.all().map(({ work, pages: own, ...person }) => ({ ...person, ...closeCounter(work), pages: pageRows(own) })),
    pages: pageRows(pages),
    daily: [...perDay].map(([day, count]) => ({ day, count })),
    attention: attention.slice(0, ATTENTION_SHOWN).map((task) => ({
      id: task.id, customer: task.customer, page: STAGE_LABEL[task.step] ?? task.step, slug: task.slug, overdue: task.overdue, held: task.held,
      lateMs: task.lateMs, unit: tatFor(task.step, tat).unit, arrived: task.arrived, people: namesOf(task.ids),
    })),
    attentionCount: attention.length,
    tatPages: ALL_STEPS.filter((step) => hasTat(step, tat)).map((step) => STAGE_LABEL[step]),
  };
}

const RESPONSES = { "Document given": "documents", "Call back later": "callBack", "Visit required": "visit", "Not interested": "notInterested" };
const leadCounter = () => ({ pending: 0, due: 0, contacts: 0, documents: 0, callBack: 0, visit: 0, notInterested: 0, lateFollowUps: 0, quotations: 0 });

export async function queryLeadsTab(user, users, defaults, range) {
  const sql = db();
  const all = canAssign(user);
  const myPages = LEAD_PAGES.filter((slug) => (defaults[slug] ?? []).includes(user.id));
  const visible = all ? sql`true` : sql`(${user.id} = any(assignees) or (cardinality(assignees) = 0
    and (page_slug = any(${myPages}::text[]) or (source = 'Field Visit' and btrim(created_by) = ${user.name}))))`;
  const followUps = Object.values(FOLLOW_UP_PAGES);
  const source = sql`
    select * from (
      select l.id, l.status, l.lead_stage, l.outcome, l.source, l.temperature, l.customer_name, l.mobile, l.created_by, l.timestamp, l.planned_date,
        coalesce(${submittedSql(sql)}, false) submitted,
        coalesce(l.status = 'open' and l.outcome = any(${followUps}::text[]) and l.planned_date <= now(), false) due,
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
      where l.status <> 'quotation'
    ) leads_now where ${visible}`;
  const day = (value) => sql`to_char(${value} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;
  const mine = nameKey(user.name);
  const byMe = (column) => (all ? sql`true` : sql`lower(btrim(${column})) = ${mine}`);
  const [[lead], contactRows, quoteRows, reasonRows] = await Promise.all([
    sql`
      with now_leads as materialized (${source}), open_leads as materialized (select * from now_leads where status = 'open')
      select
        (select coalesce(jsonb_agg(g), '[]'::jsonb) from (
          select assignees, page_slug, case when source = 'Field Visit' then btrim(created_by) end submitter,
            count(*) filter (where not submitted)::int pending, count(*) filter (where due)::int due, count(*)::int total
          from open_leads group by 1, 2, 3) g) owners,
        (select coalesce(jsonb_object_agg(place, n), '{}'::jsonb) from (
          select case when outcome = any(${followUps}::text[]) then outcome when lead_stage = 'new' then 'new' else 'other' end place, count(*)::int n
          from open_leads group by 1) g) places,
        (select coalesce(jsonb_object_agg(coalesce(nullif(temperature, ''), 'Not set'), n), '{}'::jsonb) from (
          select temperature, count(*)::int n from open_leads group by 1) g) temperature,
        (select coalesce(jsonb_agg(g), '[]'::jsonb) from (
          select coalesce(nullif(btrim(source), ''), 'Not set') source, ${day(sql`timestamp`)} as day, (timestamp >= ${range.from}) in_period, count(*)::int n
          from now_leads where timestamp >= ${range.chartFrom} group by 1, 2, 3) g) added,
        (select coalesce(jsonb_agg(g order by g.due_at), '[]'::jsonb) from (
          select id, customer_name customer, mobile, outcome, planned_date due_at, assignees, page_slug from open_leads where due
          order by planned_date limit ${ATTENTION_SHOWN}) g) due_leads`,
    sql`
      select by_user, response, ${day(sql`timestamp`)} as day, (timestamp >= ${range.from}) in_period, count(*)::int n,
        count(*) filter (where ${day(sql`timestamp`)} > ${day(sql`promised`)})::int late
      from (
        select t.*, lag(t.next_follow_up) over (partition by t.lead_id order by t.timestamp, t.id) promised from call_tracker t
      ) t where timestamp >= ${range.chartFrom} and nullif(btrim(by_user), '') is not null and ${byMe(sql`by_user`)}
      group by 1, 2, 3, 4`,
    sql`select sent_by, count(*)::int n from quotation_sent where sent_at >= ${range.from} and nullif(btrim(sent_by), '') is not null
      and ${byMe(sql`sent_by`)} group by 1`,
    sql`
      select lower(btrim(l.lost_reason)) reason, count(distinct l.id)::int n
      from call_tracker t join leads l on l.id = t.lead_id
      where t.timestamp >= ${range.from} and t.response = 'Not interested' and nullif(btrim(l.lost_reason), '') is not null and ${byMe(sql`t.by_user`)}
      group by 1 order by 2 desc, 1 limit 6`,
  ]);

  const people = peopleTable(users, leadCounter);
  const total = { ...leadCounter(), open: 0, added: 0, unassigned: 0 };
  for (const group of lead.owners) {
    total.open += group.total;
    total.pending += group.pending;
    total.due += group.due;
    const ids = group.assignees.length ? group.assignees : defaults[group.page_slug] ?? [];
    const owners = new Set(people.ofIds(all ? ids : [user.id]));
    // A Field Visit lead with no explicit assignee also belongs to the person who submitted it (as in Assigned To).
    if (all && !group.assignees.length && users.some((item) => nameKey(item.name) === nameKey(group.submitter))) owners.add(people.row(group.submitter));
    if (!owners.size) total.unassigned += group.pending;
    for (const owner of owners) { owner.pending += group.pending; owner.due += group.due; }
  }

  const contactsPerDay = new Map(range.days.map((key) => [key, 0]));
  const addedPerDay = new Map(range.days.map((key) => [key, 0]));
  for (const row of contactRows) {
    if (contactsPerDay.has(row.day)) contactsPerDay.set(row.day, contactsPerDay.get(row.day) + row.n);
    if (!row.in_period) continue;
    for (const counter of [total, people.row(row.by_user)]) {
      counter.contacts += row.n;
      counter.lateFollowUps += row.late;
      if (RESPONSES[row.response]) counter[RESPONSES[row.response]] += row.n;
    }
  }
  for (const row of quoteRows) { total.quotations += row.n; people.row(row.sent_by).quotations += row.n; }
  const sources = new Map();
  for (const row of lead.added) {
    if (addedPerDay.has(row.day)) addedPerDay.set(row.day, addedPerDay.get(row.day) + row.n);
    if (row.in_period) { total.added += row.n; sources.set(row.source, (sources.get(row.source) ?? 0) + row.n); }
  }
  const namesOf = (row) => (row.assignees.length ? row.assignees : defaults[row.page_slug] ?? [])
    .map((id) => users.find((item) => item.id === id)?.name.trim()).filter(Boolean).join(", ");

  return {
    total,
    people: people.all(),
    places: lead.places,
    temperature: lead.temperature,
    sources: [...sources].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    reasons: reasonRows.map((row) => ({ label: row.reason, count: row.n })),
    daily: range.days.map((key) => ({ day: key, contacts: contactsPerDay.get(key), added: addedPerDay.get(key) })),
    dueLeads: lead.due_leads.map((row) => ({ id: row.id, customer: row.customer, mobile: row.mobile, outcome: row.outcome, dueAt: row.due_at, people: namesOf(row) })),
  };
}
