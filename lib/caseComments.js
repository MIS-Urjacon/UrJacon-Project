import { db, tx } from "@/lib/pg";
import { assigneeIds, canSee, pageOf } from "@/lib/assign";
import { sqlReadCases } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";

// Case comments (journey). Anyone who can see the case (canSee) can read and write; only the author (or admin) edits / deletes.
const cleanFiles = (list) => (Array.isArray(list) ? list : [])
  .filter((f) => f && typeof f.url === "string" && f.url.startsWith("/api/files/"))
  .slice(0, 5)
  .map((f) => ({ url: f.url, name: String(f.name ?? "").slice(0, 200), ...(f.type ? { type: String(f.type).slice(0, 100) } : {}) }));

// Loads the case and checks that the user may see it. Returns { error, status } or { row }.
export async function visibleCase(user, defaults, caseId) {
  const [found] = await sqlReadCases([caseId]);
  if (!found) return { status: 404, error: "Case not found" };
  const row = normalizeCase(found);
  if (!canSee(user, row, defaults)) return { status: 403, error: "This case is not assigned to you" };
  return { row };
}

export async function listComments(caseId) {
  return db()`select id, body, files, created_by, created_by_id, created_at, edited_at from case_comments
    where case_id = ${caseId} and deleted_at is null order by created_at`;
}

export async function addComment(user, caseId, body, files) {
  const text = String(body ?? "").trim();
  if (!text) return { status: 400, error: "Write a comment first" };
  if (text.length > 2000) return { status: 400, error: "A comment can have at most 2000 characters" };
  await tx((sql) => sql`insert into case_comments (case_id, body, files, created_by, created_by_id)
    values (${caseId}, ${text}, ${sql.json(cleanFiles(files))}, ${user.name || user.username || "User"}, ${user.id ?? null})`);
  return { ok: true };
}

async function own(user, id) {
  const [c] = await db()`select id, case_id, created_by_id from case_comments where id = ${id} and deleted_at is null`;
  if (!c) return { status: 404, error: "Comment not found" };
  if (user.role !== "admin" && c.created_by_id !== user.id) return { status: 403, error: "You can change only your own comments" };
  return { c };
}

export async function editComment(user, id, body, files) {
  const text = String(body ?? "").trim();
  if (!text) return { status: 400, error: "Write a comment first" };
  if (text.length > 2000) return { status: 400, error: "A comment can have at most 2000 characters" };
  const r = await own(user, id);
  if (r.error) return r;
  await tx((sql) => sql`update case_comments set body = ${text}, files = ${sql.json(cleanFiles(files))}, edited_at = now() where id = ${id}`);
  return { ok: true, caseId: r.c.case_id };
}

export async function deleteComment(user, id) {
  const r = await own(user, id);
  if (r.error) return r;
  await tx((sql) => sql`update case_comments set deleted_at = now(), deleted_by = ${user.name || user.username || "User"} where id = ${id}`);
  return { ok: true, caseId: r.c.case_id };
}

// The read-state table comes with migration 20261224110000. Until it is applied, comments still show; only the "new" marks are off.
async function hasReads() {
  const [found] = await db()`select to_regclass('public.case_comment_reads') is not null ok`;
  return found.ok;
}
const readsJoin = (sql, ready, me) => (ready
  ? sql`left join case_comment_reads r on r.case_id = c.case_id and r.user_id = ${me}`
  : sql`left join (select now() as seen_at) r on true`); // no table yet: nothing counts as new

export async function markCommentsSeen(user, caseId) {
  if (!(await hasReads())) return;
  await tx((sql) => sql`insert into case_comment_reads (user_id, case_id, seen_at) values (${user.id}, ${caseId}, now())
    on conflict (user_id, case_id) do update set seen_at = now()`);
}

// Table rows get `comments` = { count, unread, last, by, at } (only cases that have comments; last = the newest comment, the current update). A failure leaves the rows as they were.
export async function attachComments(rows, user) {
  if (!rows.length) return rows;
  try {
    const sql = db();
    const ready = await hasReads();
    const found = await sql`select c.case_id, count(*)::int count,
        count(*) filter (where c.created_by_id is distinct from ${user.id ?? ""} and (r.seen_at is null or c.created_at > r.seen_at))::int unread,
        (array_agg(c.body order by c.created_at desc))[1] as last, (array_agg(c.created_by order by c.created_at desc))[1] as last_by, max(c.created_at) as last_at
      from case_comments c ${readsJoin(sql, ready, user.id ?? "")}
      where c.case_id = any(${rows.map((row) => row.id)}::text[]) and c.deleted_at is null group by c.case_id`;
    const by = new Map(found.map((f) => [f.case_id, { count: f.count, unread: f.unread, last: f.last, by: f.last_by, at: f.last_at }]));
    return rows.map((row) => (by.has(row.id) ? { ...row, comments: by.get(row.id) } : row));
  } catch (error) {
    console.error("Comment lookup failed:", error);
    return rows;
  }
}

// The bell: comments of others (last 30 days) on cases that concern me: assigned to me (or to me by default on the
// page the case is at), or I have commented on it before. Only cases I can still see.
export async function commentNotifications(user, defaults) {
  const me = user.id ?? "";
  const sql = db();
  const ready = await hasReads();
  const found = await sql`select c.id, c.case_id, c.body, c.created_by, c.created_at,
      (r.seen_at is null or c.created_at > r.seen_at) unread,
      exists (select 1 from case_comments mine where mine.case_id = c.case_id and mine.created_by_id = ${me} and mine.deleted_at is null) joined
    from case_comments c ${readsJoin(sql, ready, me)}
    where c.deleted_at is null and c.created_by_id is distinct from ${me} and c.created_at > now() - interval '30 days'
    order by c.created_at desc limit 100`;
  if (!found.length) return { rows: [], unseen: 0 };
  const cases = new Map((await sqlReadCases([...new Set(found.map((f) => f.case_id))])).map((row) => [row.id, normalizeCase(row)]));
  const rows = found.filter((f) => {
    const row = cases.get(f.case_id);
    if (!row || !canSee(user, row, defaults)) return false;
    const ids = assigneeIds(row);
    return f.joined || (ids.length ? ids.includes(me) : (defaults?.[pageOf(row)] ?? []).includes(me));
  }).map((f) => ({ id: f.id, caseId: f.case_id, customerName: cases.get(f.case_id).customerName, body: f.body, by: f.created_by, at: f.created_at, unread: f.unread }));
  return { rows: rows.slice(0, 20), unseen: rows.filter((r) => r.unread).length };
}
