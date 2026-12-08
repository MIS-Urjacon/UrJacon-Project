import { NextResponse } from "next/server";
import { readMasters, writeMasters } from "@/lib/masters";
import { MASTER_TYPES } from "@/lib/masterTypes";
import { cleanOffice, readOffices, saveOffice } from "@/lib/offices";
import { MASTERS_IMPORT_MAX } from "@/lib/mastersImport";
import { requireAdmin } from "@/lib/session";

// Admin only. Body: { masters: { branch: ["..."], dealer: [...], ... }, offices: [{ code, address }] } - any of them can be
// left out. New values are added to the masters (database); a value that already exists (any letter case) is left as it is.
// Returns { counts: { <key>: { added, existing, invalid } }, masters }.
export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const incoming = body?.masters && typeof body.masters === "object" ? body.masters : {};
  const officeRows = Array.isArray(body?.offices) ? body.offices : [];
  const total = Object.values(incoming).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0) + officeRows.length;
  if (!total) return NextResponse.json({ error: "The file has no values to import" }, { status: 400 });
  if (total > MASTERS_IMPORT_MAX) return NextResponse.json({ error: `Import at most ${MASTERS_IMPORT_MAX} values at a time` }, { status: 400 });

  const masters = await readMasters();
  const counts = {};
  for (const t of MASTER_TYPES) {
    const list = Array.isArray(incoming[t.key]) ? incoming[t.key] : null;
    if (!list) continue;
    const seen = new Set(masters[t.key].map((v) => v.toLowerCase()));
    const c = { added: 0, existing: 0, invalid: 0 };
    for (const raw of list) {
      const value = String(raw ?? "").trim().replace(/\s+/g, " ");
      if (!value || value.length > 80) { c.invalid++; continue; }
      if (seen.has(value.toLowerCase())) { c.existing++; continue; }
      seen.add(value.toLowerCase());
      masters[t.key].push(value);
      c.added++;
    }
    counts[t.key] = c;
  }
  if (Object.keys(counts).length) await writeMasters(masters);

  if (officeRows.length) {
    const have = new Set((await readOffices()).map((o) => o.code));
    const c = { added: 0, existing: 0, invalid: 0 }; // existing = the address of an existing code was updated
    for (const raw of officeRows) {
      const { office, error } = cleanOffice(raw);
      if (error) { c.invalid++; continue; }
      await saveOffice(office);
      if (have.has(office.code)) c.existing++; else { have.add(office.code); c.added++; }
    }
    counts.office = c;
  }
  return NextResponse.json({ counts, masters: await readMasters() });
}
