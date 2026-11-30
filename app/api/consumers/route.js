import { NextResponse } from "next/server";
import { requireLeadWriter } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { sqlCountConsumers, sqlSearchConsumers } from "@/lib/sql";

// Suggestion data (table suggestion_data) for the Lead form: /api/consumers?q=5152012 -> up to 8 rows whose
// BP SC Number starts with the typed digits. /api/consumers?count=1 -> { count }.
export async function GET(request) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const params = new URL(request.url).searchParams;
  if (!useDb) return NextResponse.json(params.get("count") ? { count: 0 } : []);
  if (params.get("count")) return NextResponse.json({ count: await sqlCountConsumers() });
  const q = (params.get("q") ?? "").replace(/\s+/g, "").slice(0, 40);
  if (q.length < 3) return NextResponse.json([]);
  return NextResponse.json(await sqlSearchConsumers(q));
}
