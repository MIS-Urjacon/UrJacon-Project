import { db } from "@/lib/pg";
import { attachDocuments } from "@/lib/caseDocumentsQuery";
import { STAGE_LABEL } from "@/lib/workflow";

// Customer Documents page: every case with the number of files it has, and the files of one case. Read-only; the files come from the
// same query as the Documents column of the case tables (lib/caseDocumentsQuery.js), so a file shows here as soon as it is uploaded
// on any page and a page that has no file for the customer shows nothing.
const like = (word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;
const publicRow = (row, documents) => ({
  id: row.id,
  customerName: row.customer_name,
  bpScNumber: row.bp_sc_number ?? "",
  mobile: row.mobile ?? "",
  village: row.village ?? "",
  stage: row.stage,
  stageLabel: STAGE_LABEL[row.stage] ?? row.stage,
  documentCount: documents.length,
});

export async function listCustomerDocuments({ q, page, pageSize }) {
  const sql = db();
  const words = String(q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  const search = words.length
    ? words.map((w) => sql`and (customer_name ilike ${like(w)} or coalesce(bp_sc_number, '') ilike ${like(w)} or mobile ilike ${like(w)} or id ilike ${like(w)} or village ilike ${like(w)})`)
    : sql``;
  const [{ count }] = await sql`select count(*)::int as count from cases where true ${search}`;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(page, pages);
  const found = await sql`
    select id, customer_name, bp_sc_number, mobile, village, stage from cases where true ${search}
    order by "timestamp" desc, id desc limit ${pageSize} offset ${(current - 1) * pageSize}`;
  const withDocs = await attachDocuments(found.map((r) => ({ id: r.id })));
  const docs = new Map(withDocs.map((r) => [r.id, r.documents ?? []]));
  return { rows: found.map((r) => publicRow(r, docs.get(r.id) ?? [])), total: count, page: current, pages, pageSize };
}

export async function customerDocumentsOf(caseId) {
  const sql = db();
  const [row] = await sql`select id, customer_name, bp_sc_number, mobile, village, stage from cases where id = ${String(caseId)}`;
  if (!row) return null;
  const [withDocs] = await attachDocuments([{ id: row.id }]);
  const documents = withDocs?.documents ?? [];
  return { ...publicRow(row, documents), documents };
}
