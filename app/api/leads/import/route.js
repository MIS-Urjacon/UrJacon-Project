import { NextResponse } from "next/server";
import { requireLeadImporter } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readMasters } from "@/lib/masters";
import { sqlInsertImportedLeads, sqlOpenLeadMobiles } from "@/lib/sql";
import { cleanLeadRow, LEAD_IMPORT_BATCH } from "@/lib/leadImport";

// One batch of the lead import (the browser reads the file and sends it in parts of LEAD_IMPORT_BATCH rows).
// Body: { file, dryRun?, rows: [{ n, customerName, mobile, source, village, ... }] } where n is the row number in the file.
// Every row is checked again here. A row is NOT imported when it is invalid, when its mobile number already belongs to an open
// lead, or when the same mobile number appeared earlier in the file. Answer: { inserted, skipped: [{ n, reason }] }.
export async function POST(request) {
  const guard = await requireLeadImporter();
  if (guard.error) return guard.error;
  if (!useDb) return NextResponse.json({ error: "Import needs the database (APP_DATABASE_URL)." }, { status: 501 });
  const body = await request.json().catch(() => null);
  const input = Array.isArray(body?.rows) ? body.rows : null;
  if (!input?.length) return NextResponse.json({ error: "No rows sent" }, { status: 400 });
  if (input.length > LEAD_IMPORT_BATCH) return NextResponse.json({ error: `Send at most ${LEAD_IMPORT_BATCH} rows at a time` }, { status: 400 });

  const branches = (await readMasters()).branch ?? [];
  const skipped = [];
  const valid = [];
  for (const item of input) {
    const n = Number(item?.n) || 0;
    const { row, error } = cleanLeadRow(item, { branches });
    if (error) skipped.push({ n, reason: error });
    else valid.push({ n, row, last10: row.mobile.replace(/\D/g, "").slice(-10) });
  }

  // The same mobile number twice in one part: the first row wins.
  const firstRow = new Map();
  const unique = [];
  for (const v of valid) {
    if (firstRow.has(v.last10)) skipped.push({ n: v.n, reason: `Same mobile number as row ${firstRow.get(v.last10)} of this file` });
    else { firstRow.set(v.last10, v.n); unique.push(v); }
  }
  // A mobile number that already has an open lead (earlier parts of this file included).
  const taken = await sqlOpenLeadMobiles(unique.map((v) => v.last10));
  const toSave = [];
  for (const v of unique) {
    if (taken.has(v.last10)) skipped.push({ n: v.n, reason: "An open lead with this mobile number already exists" });
    else toSave.push(v.row);
  }

  // dryRun: only the check (the import table asks it right after a file is opened, and again for a row whose mobile number was edited).
  if (body?.dryRun === true) return NextResponse.json({ inserted: 0, dryRun: true, skipped: skipped.sort((x, y) => x.n - y.n) });

  const file = String(body?.file ?? "").slice(0, 120);
  let inserted = 0;
  try {
    inserted = await sqlInsertImportedLeads(toSave, { user: guard.user.name ?? "Unknown", file, at: new Date().toISOString() });
  } catch (e) {
    console.error("lead import failed:", e);
    return NextResponse.json({ error: "Could not save these leads. Nothing from this part was saved." }, { status: 500 });
  }
  return NextResponse.json({ inserted, skipped: skipped.sort((a, b) => a.n - b.n) });
}
