import { db } from "@/lib/pg";

// Monitoring: every commissioned case whose commissioning entry said "Wi-Fi Available = Yes" (Plant Commissioning > generationWifi) is
// watched here for day-to-day inverter performance. One reading per case per day (table inverter_readings). The case itself stays on its
// own pipeline page; this is a separate, read-mostly list. A notification to the service in-charge is not built yet (owner: not decided who).
import { READING_STATUS } from "@/lib/monitoringStatus";
export { READING_STATUS };

const like = (w) => `%${w.replace(/[\\%_]/g, "\\$&")}%`;
const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const watched = (sql) => sql`
  from cases c
  join lateral (select p.* from plant_commissioning p where p.case_id = c.id and p.actual_date is not null order by p.attempt desc limit 1) pc on true
  left join lateral (select r.* from inverter_readings r where r.case_id = c.id order by r.reading_date desc limit 1) lr on true
  where pc.extra ->> 'wifiAvailable' = 'Yes' and c.stage <> 'lostDeal'`;

export async function listMonitoring({ q, page, pageSize, attention }) {
  const sql = db();
  const today = todayIst();
  const words = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  const search = words.length
    ? words.map((w) => sql`and (c.customer_name ilike ${like(w)} or coalesce(c.bp_sc_number, '') ilike ${like(w)} or c.id ilike ${like(w)} or c.mobile ilike ${like(w)} or c.village ilike ${like(w)} or coalesce(pc.inverter_id, '') ilike ${like(w)})`)
    : sql``;
  // Needs attention: the last reading is not Normal, or there is no reading from the last 2 days.
  const attn = attention ? sql`and (lr.id is null and pc.actual_date::date < ${today}::date - 1 or lr.status <> 'Normal' or lr.reading_date < ${today}::date - 2)` : sql``;
  const [{ count }] = await sql`select count(*)::int as count ${watched(sql)} ${search} ${attn}`;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const rows = await sql`
    select c.id, c.customer_name, c.bp_sc_number, c.mobile, c.village, c.state, pc.inverter_id, pc.extra ->> 'inverterCompany' company,
      pc.extra ->> 'installationRating' rating, pc.actual_date commissioned_at,
      lr.reading_date last_date, lr.generation_kwh last_kwh, lr.status last_status
    ${watched(sql)} ${search} ${attn}
    order by (lr.id is null) desc, (lr.status = 'Normal') asc, lr.reading_date asc nulls first, c.id desc
    limit ${pageSize} offset ${(current - 1) * pageSize}`;
  return {
    rows: rows.map((r) => ({
      id: r.id, customerName: r.customer_name, bpScNumber: r.bp_sc_number ?? "", mobile: r.mobile ?? "", village: r.village ?? "", state: r.state ?? "",
      inverterId: r.inverter_id ?? "", company: r.company ?? "", rating: r.rating ?? "", commissionedAt: r.commissioned_at,
      lastDate: r.last_date ? String(r.last_date instanceof Date ? r.last_date.toISOString().slice(0, 10) : r.last_date).slice(0, 10) : null,
      lastKwh: r.last_kwh == null ? null : Number(r.last_kwh), lastStatus: r.last_status ?? "",
    })),
    total: count, page: current, pages, pageSize,
  };
}

async function isWatched(caseId) {
  const sql = db();
  const [r] = await sql`select c.id ${watched(sql)} and c.id = ${caseId}`;
  return Boolean(r);
}

export async function readingsOf(caseId) {
  if (!(await isWatched(caseId))) return null;
  const rows = await db()`
    select reading_date, generation_kwh, status, remark, recorded_by, recorded_at from inverter_readings
    where case_id = ${caseId} order by reading_date desc limit 90`;
  return rows.map((r) => ({
    date: String(r.reading_date instanceof Date ? r.reading_date.toISOString() : r.reading_date).slice(0, 10),
    generationKwh: r.generation_kwh == null ? null : Number(r.generation_kwh),
    status: r.status, remark: r.remark ?? "", recordedBy: r.recorded_by ?? "", recordedAt: r.recorded_at,
  }));
}

export async function saveReading(caseId, input, user) {
  if (!(await isWatched(caseId))) return { error: "This case is not in Monitoring (it needs a commissioning entry with Wi-Fi available)" };
  const date = String(input.date ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { error: "Select a valid date" };
  if (date > todayIst()) return { error: "The date cannot be in the future" };
  const status = String(input.status ?? "");
  if (!READING_STATUS.includes(status)) return { error: "Select the inverter status" };
  const kwhRaw = input.generationKwh === "" || input.generationKwh == null ? null : Number(input.generationKwh);
  if (kwhRaw != null && !(kwhRaw >= 0 && kwhRaw < 100000)) return { error: "Enter a valid generation in kWh" };
  const remark = String(input.remark ?? "").trim().slice(0, 500);
  if (status !== "Normal" && !remark) return { error: "Write a remark when the status is not Normal" };
  await db()`
    insert into inverter_readings (case_id, reading_date, generation_kwh, status, remark, recorded_by)
    values (${caseId}, ${date}::date, ${kwhRaw}, ${status}, ${remark}, ${user.name ?? ""})
    on conflict (case_id, reading_date) do update set generation_kwh = excluded.generation_kwh, status = excluded.status,
      remark = excluded.remark, recorded_by = excluded.recorded_by, recorded_at = now()`;
  return { ok: true };
}
