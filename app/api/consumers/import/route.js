import { NextResponse } from "next/server";
import { requireLeadImporter } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { sqlUpsertConsumers } from "@/lib/sql";
import { cleanConsumer, IMPORT_BATCH } from "@/lib/consumers";

// One batch of the Excel import (the browser reads the file and sends it in parts of IMPORT_BATCH rows).
// Body: { rows: [{ bpScNumber, customerName, mobileNumber, village }] }. Every row is checked again here.
export async function POST(request) {
  const guard = await requireLeadImporter();
  if (guard.error) return guard.error;
  if (!useDb) return NextResponse.json({ error: "Import needs the database (APP_DATABASE_URL)." }, { status: 501 });
  const body = await request.json().catch(() => null);
  const input = Array.isArray(body?.rows) ? body.rows : null;
  if (!input) return NextResponse.json({ error: "No rows sent" }, { status: 400 });
  if (input.length > IMPORT_BATCH) return NextResponse.json({ error: `Send at most ${IMPORT_BATCH} rows at a time` }, { status: 400 });

  // Same SCNO twice in one part: the last row wins (as when the file is imported again).
  const bySc = new Map();
  let skipped = 0;
  for (const raw of input) {
    const { row } = cleanConsumer(raw);
    if (!row) { skipped++; continue; }
    bySc.set(row.bpScNumber, row);
  }
  const result = await sqlUpsertConsumers([...bySc.values()]);
  return NextResponse.json({ ...result, skipped, duplicates: input.length - skipped - bySc.size });
}
