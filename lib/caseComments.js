import { db, tx } from "@/lib/pg";
import { canSee } from "@/lib/assign";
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
