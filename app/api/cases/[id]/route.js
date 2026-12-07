import { NextResponse } from "next/server";
import { getCase, readCases, saveCase, removeCase } from "@/lib/store";
import { getSession, requireAdmin } from "@/lib/session";
import { canAssign } from "@/lib/assign";
import { useDb } from "@/lib/pg";
import { sqlCaseNumberExists } from "@/lib/sql";
import { CORRECTION_FILE_FIELDS } from "@/lib/correctionFile";

const FIELDS = [
  "bpScNumber",
  "customerName",
  "village",
  "productCode",
  "branch",
  "dealer",
  "liaisoning",
  "route",
];

export async function PUT(request, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canAssign(user)) return NextResponse.json({ error: "Admin or management access required" }, { status: 403 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const current = await getCase(id);
  if (!current) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }
  const bp = typeof body?.bpScNumber === "string" ? body.bpScNumber.trim() : "";
  if (!bp || typeof body?.customerName !== "string" || !body.customerName.trim()) {
    return NextResponse.json(
      { error: "BP SC Number and Customer Name are required" },
      { status: 400 }
    );
  }
  if (useDb ? await sqlCaseNumberExists(bp, id) : (await readCases()).some((c) => c.id !== id && c.bpScNumber === bp)) {
    return NextResponse.json(
      { error: "This BP SC Number already exists" },
      { status: 409 }
    );
  }
  const updated = { ...current };
  for (const f of FIELDS) updated[f] = (body[f] ?? "").toString().trim();
  updated.dealAmount = Number(body.dealAmount) || 0;
  try {
    await saveCase(updated, { checkRevision: Boolean(CORRECTION_FILE_FIELDS[current.stage]) });
  } catch (error) {
    if (error.code === "CASE_CHANGED") return NextResponse.json({ error: error.message }, { status: 409 });
    if (error.code === "23505" && error.constraint_name === "cases_bp_sc_number_key") {
      return NextResponse.json({ error: "This BP SC Number already exists" }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request, { params }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await params;
  await removeCase(id);
  return NextResponse.json({ ok: true });
}
