import { db, tx } from "@/lib/pg";
import { ENTRY_KINDS, STOCK_CATEGORIES, STOCK_UNITS } from "@/lib/imsRules";

// IMS: the stock of every material (owner decision, 2026-12-28).
//   stock = opening + purchase + return - other out - dispatched
// "Dispatched" is read by the database view stock_lines from the Material List of the Dispatch page (nothing is written when a case is
// dispatched), so the case flow is untouched and a reverted dispatch gives its material back. Every sum, filter and page is done in SQL.
// Tables: stock_items, stock_entries, stock_matches, and stock_parsed (each Material List read once by stock_sync()).

const round = (n) => Math.round(n * 100) / 100;
const day = (v) => (v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
export const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const text = (v, max) => String(v ?? "").trim().slice(0, max);
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
const amount = (v) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) && n < 1e8 ? round(n) : null; };

const like = (w) => `%${w.replace(/[\\%_]/g, "\\$&")}%`;
const words = (q) => String(q ?? "").split(/\s+/).filter(Boolean).slice(0, 5);
// Every word must be found in one of the columns. columns: sql fragments.
const search = (sql, q, columns) => words(q).reduce((done, w) => sql`${done} and (${columns.reduce((all, c, i) => (i ? sql`${all} or ${c} ilike ${like(w)}` : sql`${c} ilike ${like(w)}`), sql``)})`, sql``);

// The stock of every item, added up by the database. Used inside a query as: with ${balance(sql)} select ... from stock
// sl = the dispatch lines, read once per query (the summary also counts from it).
const balance = (sql) => sql`
  sl as (select item_id, status, qty from stock_lines), e as (
    select item_id, count(*) n,
      coalesce(sum(qty) filter (where kind = 'opening'), 0) opening, coalesce(sum(qty) filter (where kind = 'purchase'), 0) purchased,
      coalesce(sum(qty) filter (where kind = 'return'), 0) returned, coalesce(sum(qty) filter (where kind = 'out'), 0) other_out
    from stock_entries where cancelled_at is null group by item_id
  ), d as (
    select item_id, sum(qty) dispatched from sl where status = 'ok' group by item_id
  ), sums as (
    select i.id, i.name, i.category, i.unit, i.min_qty, i.start_date::text start_date, coalesce(e.n, 0) entries,
      coalesce(e.opening, 0) opening, coalesce(e.purchased, 0) purchased, coalesce(e.returned, 0) returned, coalesce(e.other_out, 0) other_out,
      coalesce(d.dispatched, 0) dispatched,
      coalesce(e.opening + e.purchased + e.returned - e.other_out, 0) - coalesce(d.dispatched, 0) in_stock
    from stock_items i left join e on e.item_id = i.id left join d on d.item_id = i.id
  ), stock as (
    select *, case when entries = 0 then 'new' when in_stock <= 0 then 'out' when in_stock <= min_qty then 'low' else 'ok' end state from sums
  )`;

const stockOut = (r) => ({
  id: r.id, name: r.name, category: r.category, unit: r.unit, minQty: Number(r.min_qty), startDate: r.start_date,
  opening: Number(r.opening), purchased: Number(r.purchased), returned: Number(r.returned), otherOut: Number(r.other_out),
  dispatched: Number(r.dispatched), inStock: Number(r.in_stock), state: r.state,
});
const entryOut = (r) => ({
  id: r.id, itemId: r.item_id, itemName: r.item_name, unit: r.unit, kind: r.kind, qty: Number(r.qty), date: day(r.entry_date), rate: r.rate == null ? null : Number(r.rate),
  supplier: r.supplier, billNo: r.bill_no, remark: r.remark, by: r.created_by ?? "", at: r.created_at, cancelledAt: r.cancelled_at, cancelledBy: r.cancelled_by ?? "",
});
const lineOut = (r) => ({
  id: `${r.case_id}|${r.name_key}`, caseId: r.case_id, customerName: r.customer_name ?? "", bpScNumber: r.bp_sc_number ?? "",
  name: r.name, written: r.written, date: r.date, by: r.submitted_by ?? "", status: r.status, itemId: r.item_id, itemName: r.item_name, unit: r.unit,
  qty: r.qty == null ? null : Number(r.qty),
});

// Reads the Material List of dispatches made (or changed, or reverted) since the last visit; nothing to do most of the time.
const sync = (sql) => sql`select stock_sync()`;

// The numbers at the top of the page and on the tabs (one query).
export async function imsSummary() {
  const sql = db();
  await sync(sql);
  const [r] = await sql`
    with ${balance(sql)}, l as (select status, count(*)::int n from sl group by status)
    select
      (select count(*)::int from stock) stock,
      (select count(*)::int from stock where state in ('low', 'out')) low,
      (select count(*)::int from stock where state = 'new') not_counted,
      (select count(*)::int from stock_entries) entries,
      coalesce((select sum(n)::int from l where status = 'ok'), 0) dispatched,
      coalesce((select sum(n)::int from l where status in ('match', 'qty')), 0) to_match,
      (select count(*)::int from stock_dispatches where material_list !~ '[[:alnum:]]' and dispatched_on >= (select min(start_date) from stock_items)) no_list,
      (select count(*)::int from stock_dispatches where dispatched_on > ${todayIst()}::date - 30) cases30`;
  return { stock: r.stock, low: r.low, notCounted: r.not_counted, entries: r.entries, dispatched: r.dispatched, match: r.to_match, noList: r.no_list, cases30: r.cases30 };
}

// The item list of the popups' dropdowns: names and units only.
export async function itemOptions() {
  const rows = await db()`select id, name, unit, start_date::text start_date from stock_items order by category, name`;
  return rows.map((r) => ({ id: r.id, name: r.name, unit: r.unit, startDate: r.start_date }));
}

// One page of one tab. Filtering, sorting and paging happen in the database; only that page's rows come back.
export async function listIms({ tab, q, page, pageSize, category, state }) {
  const sql = db();
  const offset = (Math.max(1, page) - 1) * pageSize;
  if (tab !== "entries") await sync(sql);
  let rows;
  if (tab === "entries") {
    rows = await sql`
      select e.id, e.item_id, e.kind, e.qty, e.entry_date::text entry_date, e.rate, e.supplier, e.bill_no, e.remark, e.created_by, e.created_at,
        e.cancelled_at, e.cancelled_by, i.name item_name, i.unit, count(*) over()::int total
      from stock_entries e join stock_items i on i.id = e.item_id
      where true ${search(sql, q, [sql`i.name`, sql`e.supplier`, sql`e.bill_no`, sql`e.remark`])}
      order by e.created_at desc, e.id desc limit ${pageSize} offset ${offset}`;
  } else if (tab === "dispatched" || tab === "match") {
    rows = await sql`
      select l.case_id, l.name_key, l.name, l.written, l.dispatched_on::text date, l.submitted_by, l.status, l.item_id, l.item_name, l.unit, l.qty,
        c.customer_name, c.bp_sc_number, count(*) over()::int total
      from stock_lines l join cases c on c.id = l.case_id
      where ${tab === "match" ? sql`l.status in ('match', 'qty')` : sql`l.status = 'ok'`}
        ${search(sql, q, [sql`l.name`, sql`l.item_name`, sql`c.customer_name`, sql`coalesce(c.bp_sc_number, '')`, sql`l.case_id`])}
      order by l.actual_date desc, l.case_id, l.name_key limit ${pageSize} offset ${offset}`;
  } else {
    rows = await sql`
      with ${balance(sql)}
      select *, count(*) over()::int total from stock
      where true ${search(sql, q, [sql`name`, sql`category`])}
        ${category ? sql`and category = ${category}` : sql``}
        ${state === "low" ? sql`and state in ('low', 'out')` : state ? sql`and state = ${state}` : sql``}
      order by category, name limit ${pageSize} offset ${offset}`;
  }
  // A page past the end (rows were removed meanwhile): show the first one instead.
  if (!rows.length && page > 1) return listIms({ tab, q, page: 1, pageSize, category, state });
  const total = rows[0]?.total ?? 0;
  const shape = tab === "entries" ? entryOut : tab === "dispatched" || tab === "match" ? lineOut : stockOut;
  return { rows: rows.map(shape), total, page: Math.max(1, page), pages: Math.max(1, Math.ceil(total / pageSize)), pageSize };
}

// One item's own register: its latest entries and dispatches, newest first.
export async function itemHistory(id) {
  const sql = db();
  await sync(sql);
  const rows = await sql`
    select * from (
      select 'e' || e.id id, e.kind, e.qty, e.entry_date::text date, e.created_at at, e.created_by by_name, e.cancelled_at, e.supplier, e.bill_no, e.rate, e.remark,
        null::text case_id, null::text customer_name
      from stock_entries e where e.item_id = ${id}
      union all
      select l.case_id || '|' || l.name_key, 'dispatch', l.qty, l.dispatched_on::text, l.actual_date, l.submitted_by, null, '', '', null, '', l.case_id, c.customer_name
      from stock_lines l join cases c on c.id = l.case_id where l.item_id = ${id} and l.status = 'ok'
    ) x order by date desc, at desc limit 200`;
  return {
    history: rows.map((r) => ({
      id: r.id, kind: r.kind, sign: r.kind === "out" || r.kind === "dispatch" ? -1 : 1, qty: Number(r.qty), date: r.date, by: r.by_name ?? "",
      cancelledAt: r.cancelled_at, supplier: r.supplier, billNo: r.bill_no, rate: r.rate == null ? null : Number(r.rate), remark: r.remark,
      caseId: r.case_id, customerName: r.customer_name,
    })),
  };
}

function cleanItem(input) {
  const name = text(input.name, 120).replace(/\s+/g, " ");
  if (!/[\p{L}\p{N}]/u.test(name)) return { error: "Enter the item name" };
  if (!STOCK_UNITS.includes(input.unit)) return { error: "Select the unit" };
  if (!STOCK_CATEGORIES.includes(input.category)) return { error: "Select the category" };
  const minQty = input.minQty === "" || input.minQty == null ? 0 : amount(input.minQty);
  if (minQty == null || minQty < 0) return { error: "Enter a valid low stock limit" };
  const startDate = text(input.startDate, 10) || todayIst();
  if (!isDay(startDate) || startDate > todayIst()) return { error: "Select a valid start date (not in the future)" };
  return { name, unit: input.unit, category: input.category, minQty, startDate };
}

export async function saveItem(input, user) {
  const c = cleanItem(input);
  if (c.error) return c;
  const id = Number(input.id) || 0;
  try {
    return await tx(async (sql) => {
      if (!id) {
        const [r] = await sql`insert into stock_items (name, name_key, category, unit, min_qty, start_date, created_by)
          values (${c.name}, stock_key(${c.name}), ${c.category}, ${c.unit}, ${c.minQty}, ${c.startDate}::date, ${user.name}) returning id`;
        return { ok: true, id: r.id };
      }
      const [old] = await sql`select name_key, unit, stock_key(${c.name}) new_key, exists (select 1 from stock_entries where item_id = ${id}) used from stock_items where id = ${id} for update`;
      if (!old) return { error: "This item is not in the list any more" };
      if (old.used && old.unit !== c.unit) return { error: "The unit cannot be changed: this item already has entries" };
      await sql`update stock_items set name = ${c.name}, name_key = ${old.new_key}, category = ${c.category}, unit = ${c.unit}, min_qty = ${c.minQty}, start_date = ${c.startDate}::date where id = ${id}`;
      // Dispatches written with the old name keep counting for this item.
      if (old.name_key !== old.new_key) await sql`insert into stock_matches (name_key, item_id, created_by) values (${old.name_key}, ${id}, ${user.name}) on conflict (name_key, (coalesce(case_id, ''))) do nothing`;
      return { ok: true, id };
    });
  } catch (e) {
    if (e.code === "23505") return { error: "An item with this name already exists" };
    throw e;
  }
}

export async function removeItem(id) {
  return tx(async (sql) => {
    const [used] = await sql`select 1 from stock_entries where item_id = ${id} limit 1`;
    if (used) return { error: "This item has stock entries, so it cannot be removed" };
    await sql`delete from stock_items where id = ${id}`;
    return { ok: true };
  });
}

// One bill (or one count) with several items: all lines are saved, or none.
export async function saveEntries(input, user) {
  if (!Object.hasOwn(ENTRY_KINDS, String(input.kind))) return { error: "Select the entry type" };
  const date = text(input.date, 10);
  if (!isDay(date) || date > todayIst()) return { error: "Select a valid date (not in the future)" };
  const supplier = text(input.supplier, 120), billNo = text(input.billNo, 60), remark = text(input.remark, 500);
  if (input.kind === "purchase" && !supplier) return { error: "Enter the supplier" };
  if (input.kind === "out" && !remark) return { error: "Write why this stock went out" };
  const given = Array.isArray(input.lines) ? input.lines.slice(0, 100) : [];
  if (!given.length) return { error: "Add at least one item" };
  const lines = [];
  for (const [i, l] of given.entries()) {
    const itemId = Number(l?.itemId), qty = amount(l?.qty);
    if (!Number.isInteger(itemId) || itemId <= 0) return { error: `Row ${i + 1}: select the item` };
    if (!(qty > 0)) return { error: `Row ${i + 1}: enter a valid quantity` };
    const rate = input.kind !== "purchase" || l.rate === "" || l.rate == null ? null : amount(l.rate);
    if (input.kind === "purchase" && l.rate !== "" && l.rate != null && !(rate >= 0)) return { error: `Row ${i + 1}: enter a valid rate` };
    lines.push({ itemId, qty, rate });
  }
  return tx(async (sql) => {
    const ids = [...new Set(lines.map((l) => l.itemId))];
    const found = await sql`select id from stock_items where id = any(${ids})`;
    if (found.length !== ids.length) return { error: "An item is not in the list any more. Reload the page." };
    for (const l of lines) {
      await sql`insert into stock_entries (item_id, kind, qty, entry_date, rate, supplier, bill_no, remark, created_by)
        values (${l.itemId}, ${input.kind}, ${l.qty}, ${date}::date, ${l.rate}, ${supplier}, ${billNo}, ${remark}, ${user.name})`;
    }
    return { ok: true, saved: lines.length };
  });
}

// A wrong entry is cancelled, not deleted: it stays in the list, crossed out, and no longer counts.
export async function cancelEntry(id, user, full) {
  return tx(async (sql) => {
    const [row] = await sql`select created_by, cancelled_at from stock_entries where id = ${id} for update`;
    if (!row) return { error: "Entry not found" };
    if (row.cancelled_at) return { error: "This entry is already cancelled" };
    if (!full && row.created_by !== user.name) return { error: "Only the person who made this entry, or the admin, can cancel it" };
    await sql`update stock_entries set cancelled_at = now(), cancelled_by = ${user.name} where id = ${id}`;
    return { ok: true };
  });
}

// Tells IMS which item a dispatch line is. always = every dispatch with this name; otherwise only this case.
export async function saveMatch(input, user) {
  const name = text(input.name, 2000), caseId = text(input.caseId, 40);
  if (!name || !caseId) return { error: "This dispatch line was not found" };
  const ignore = input.ignore === true;
  const itemId = ignore ? null : Number(input.itemId);
  if (!ignore && !(Number.isInteger(itemId) && itemId > 0)) return { error: "Select the stock item" };
  const qty = ignore || input.qty === "" || input.qty == null ? null : amount(input.qty);
  if (input.qty !== "" && input.qty != null && !ignore && !(qty >= 0)) return { error: "Enter a valid quantity" };
  return tx(async (sql) => {
    if (itemId && !(await sql`select 1 from stock_items where id = ${itemId}`).length) return { error: "This item is not in the list any more" };
    if (!(await sql`select 1 from dispatch where case_id = ${caseId} limit 1`).length) return { error: "This dispatch was not found" };
    const put = (c, n) => sql`insert into stock_matches (name_key, case_id, item_id, qty, created_by) values (stock_key(${name}), ${c}, ${itemId}, ${n}, ${user.name})
      on conflict (name_key, (coalesce(case_id, ''))) do update set item_id = excluded.item_id, qty = excluded.qty, created_by = excluded.created_by, created_at = now()`;
    if (input.always === true) await put(null, null);
    if (input.always !== true || qty != null) await put(caseId, qty);
    return { ok: true };
  });
}
