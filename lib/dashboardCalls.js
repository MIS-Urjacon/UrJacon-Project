// The "Runo Calls" tab of the Dashboard: the calls Runo CRM reported (table call_logs), for the chosen period. Read-only, every
// number is added up by the database.
//  - Attended = an outgoing call the customer picked up (it has talk time). Not picked = outgoing with no talk time.
//  - Received = an incoming call with talk time. Missed = a missed call (or an incoming one with no talk time).
//  - Call back is counted per customer number: done when, after the latest missed call, we called the number or talked with it.
//  - Admin, PC and management see everyone; anybody else only the calls Runo reports under their own name.
import { db } from "@/lib/pg";
import { canAssign } from "@/lib/assign";

const LIST_SHOWN = 50;
const nameKey = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export async function queryCallsTab(me, users, range) {
  const sql = db();
  const all = canAssign(me);
  const at = (t) => sql`coalesce(${sql(t)}.start_time, ${sql(t)}.received_at)`;
  const mine = all ? sql`true` : sql`lower(btrim(regexp_replace(c.called_by, '\\s+', ' ', 'g'))) = ${nameKey(me.name)}`;
  // c = my calls; missed = one row per number with a missed call in the period (its latest one), and whether it was called back.
  const base = sql`
    with c as (
      select *, ${at("c")} at,
        case when call_type = 'outgoing' then case when duration_seconds > 0 then 'attended' else 'notPicked' end
             when call_type = 'incoming' and duration_seconds > 0 then 'received' else 'missed' end status
      from call_logs c where call_type <> '' and ${at("c")} >= ${range.chartFrom} and ${mine}
    ), p as (select * from c where at >= ${range.from}),
    missed as (
      select m.*, exists (
        select 1 from call_logs n where n.phone_digits = m.phone_digits and m.phone_digits <> '' and ${at("n")} > m.at
          and (n.call_type = 'outgoing' or n.duration_seconds > 0)) done
      from (
        select distinct on (coalesce(nullif(phone_digits, ''), call_id)) *, count(*) over (partition by coalesce(nullif(phone_digits, ''), call_id)) times
        from p where status = 'missed' order by coalesce(nullif(phone_digits, ''), call_id), at desc
      ) m
    )`;
  const [agents, days, pending, [last], [waiting]] = await Promise.all([
    sql`${base}
      select coalesce(nullif(btrim(a.name), ''), 'Not set') name, a.calls, a.outgoing, a.attended, a.not_picked, a.received, a.missed, a.talk,
        coalesce(m.called_back, 0) called_back, coalesce(m.pending_back, 0) pending_back
      from (
        select called_by name, count(*)::int calls, count(*) filter (where call_type = 'outgoing')::int outgoing,
          count(*) filter (where status = 'attended')::int attended, count(*) filter (where status = 'notPicked')::int not_picked,
          count(*) filter (where status = 'received')::int received, count(*) filter (where status = 'missed')::int missed,
          coalesce(sum(duration_seconds), 0)::int talk
        from p group by 1
      ) a left join (
        select called_by name, count(*) filter (where done)::int called_back, count(*) filter (where not done)::int pending_back from missed group by 1
      ) m on m.name = a.name`,
    sql`${base} select to_char(at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day, count(*)::int n from c group by 1`,
    sql`${base}
      select m.call_id, m.phone_number, m.customer_name, m.called_by, m.at, m.times::int, m.case_id, m.lead_id from missed m
      where not m.done order by m.at limit ${LIST_SHOWN}`,
    sql`select max(${at("c")}) at from call_logs c where ${mine}`,
    // Calls Runo sent that are not in the call log (the webhook secret did not match).
    all ? sql`select count(distinct e.payload->>'callId')::int n from runo_webhook_events e
      where e.payload ? 'phoneNumber' and not exists (select 1 from call_logs l where l.call_id = e.payload->>'callId')` : Promise.resolve([{ n: 0 }]),
  ]);
  const people = agents.map((r) => {
    const same = users.filter((user) => nameKey(user.name) === nameKey(r.name));
    return {
      name: r.name, active: !same.length || same.some((user) => user.active), sameName: same.length,
      calls: r.calls, outgoing: r.outgoing, attended: r.attended, notPicked: r.not_picked, received: r.received, missed: r.missed,
      calledBack: r.called_back, pendingBack: r.pending_back, talk: r.talk,
    };
  });
  const keys = ["calls", "outgoing", "attended", "notPicked", "received", "missed", "calledBack", "pendingBack", "talk"];
  const total = Object.fromEntries(keys.map((key) => [key, people.reduce((sum, row) => sum + row[key], 0)]));
  const perDay = new Map(days.map((r) => [r.day, r.n]));
  return {
    people, total,
    daily: range.days.map((day) => ({ day, count: perDay.get(day) ?? 0 })),
    pending: pending.map((r) => ({
      id: r.call_id, phone: r.phone_number, customer: r.customer_name, by: r.called_by, at: r.at, times: r.times, caseId: r.case_id, leadId: r.lead_id,
    })),
    lastCallAt: last?.at ?? null,
    notAdded: waiting.n,
  };
}
