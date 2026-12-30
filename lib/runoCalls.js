// The Runo page (Information): who talked to which number, and how many times. Read from call_logs, every count, filter and page
// is done by the database. Same words as the Dashboard tab: attended / not picked = outgoing with / without talk time, received =
// an answered incoming call, missed = not answered. Admin, PC and management see everyone; anybody else only their own calls.
import { db } from "@/lib/pg";
import { canAssign } from "@/lib/assign";
import { periodRange, PERIODS } from "@/lib/dashboardPeriod";

export const CALL_STATUSES = ["attended", "notPicked", "received", "missed"];
const nameKey = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const like = (word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

// c = the calls this user may see, in the chosen period ("all" = no limit).
function visible(sql, me, period) {
  const from = PERIODS.some((item) => item.key === period) ? periodRange(period).from : null;
  const mine = canAssign(me) ? sql`true` : sql`lower(btrim(regexp_replace(l.called_by, '\\s+', ' ', 'g'))) = ${nameKey(me.name)}`;
  return sql`
    with c as (
      select l.call_id, l.phone_number, coalesce(nullif(l.phone_digits, ''), l.call_id) number_key, l.duration_seconds, l.recording_url,
        l.case_id, l.lead_id, coalesce(l.start_time, l.received_at) at, coalesce(nullif(btrim(l.called_by), ''), 'Not set') person,
        coalesce(nullif(btrim(cs.customer_name), ''), nullif(btrim(ld.customer_name), ''), nullif(btrim(l.customer_name), ''), '') customer,
        case when l.call_type = 'outgoing' then case when l.duration_seconds > 0 then 'attended' else 'notPicked' end
             when l.call_type = 'incoming' and l.duration_seconds > 0 then 'received' else 'missed' end status
      from call_logs l left join cases cs on cs.id = l.case_id left join leads ld on ld.id = l.lead_id
      where l.call_type <> '' and ${mine} ${from ? sql`and coalesce(l.start_time, l.received_at) >= ${from}` : sql``}
    )`;
}

const callOut = (r) => ({
  id: r.call_id, at: r.at, person: r.person, customer: r.customer, phone: r.phone_number, status: r.status, seconds: r.duration_seconds,
  recording: /^https:\/\//i.test(r.recording_url) ? r.recording_url : "", caseId: r.case_id, leadId: r.lead_id,
});

// One page. view "numbers": one row per person and customer number. view "calls": every call.
export async function listRunoCalls(me, { view, period, person, status, q, page, pageSize }) {
  const sql = db();
  const base = visible(sql, me, period);
  const words = String(q ?? "").split(/\s+/).filter(Boolean).slice(0, 5);
  const search = words.reduce((done, w) => sql`${done} and (customer ilike ${like(w)} or phone_number ilike ${like(w)} or person ilike ${like(w)})`, sql``);
  const filtered = sql`${base}, f as (
    select * from c where true ${person ? sql`and person = ${person}` : sql``} ${CALL_STATUSES.includes(status) ? sql`and status = ${status}` : sql``} ${search}
  )`;
  const offset = (Math.max(1, page) - 1) * pageSize;
  const rows = view === "calls"
    ? await sql`${filtered} select *, count(*) over()::int total from f order by at desc, call_id limit ${pageSize} offset ${offset}`
    : await sql`${filtered}
      select person, number_key, max(phone_number) phone_number, (array_agg(customer order by (customer = ''), at desc))[1] customer,
        count(*)::int calls, count(*) filter (where status = 'attended')::int attended, count(*) filter (where status = 'notPicked')::int not_picked,
        count(*) filter (where status = 'received')::int received, count(*) filter (where status = 'missed')::int missed,
        sum(duration_seconds)::int talk, max(at) last_at, (array_agg(status order by at desc))[1] last_status,
        max(case_id) case_id, max(lead_id) lead_id, count(*) over()::int total
      from f group by person, number_key order by max(at) desc, person, number_key limit ${pageSize} offset ${offset}`;
  if (!rows.length && page > 1) return listRunoCalls(me, { view, period, person, status, q, page: 1, pageSize });
  const [summary] = await sql`${filtered}
    select count(*)::int calls, count(distinct number_key)::int numbers, count(distinct number_key) filter (where duration_seconds > 0)::int talked,
      coalesce(sum(duration_seconds), 0)::int talk from f`;
  const people = await sql`${base} select person name, count(*)::int calls from c group by person order by person`;
  const total = rows[0]?.total ?? 0;
  return {
    rows: view === "calls" ? rows.map(callOut) : rows.map((r) => ({
      id: `${r.person}|${r.number_key}`, person: r.person, number: r.number_key, phone: r.phone_number, customer: r.customer, calls: r.calls,
      attended: r.attended, notPicked: r.not_picked, received: r.received, missed: r.missed, talk: r.talk, lastAt: r.last_at, lastStatus: r.last_status,
      caseId: r.case_id, leadId: r.lead_id,
    })),
    total, page: Math.max(1, page), pages: Math.max(1, Math.ceil(total / pageSize)), pageSize,
    summary, people,
  };
}

// Every call with one number (that this user may see), newest first.
export async function numberHistory(me, number) {
  const sql = db();
  const rows = await sql`${visible(sql, me, "all")} select * from c where number_key = ${number} order by at desc limit 200`;
  return { calls: rows.map(callOut) };
}
