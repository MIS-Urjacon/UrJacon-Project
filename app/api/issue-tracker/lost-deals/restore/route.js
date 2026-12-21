import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { issueScope } from "@/lib/issueAccess";
import { restoreDeal } from "@/lib/lostDeals";
import { readTatConfig } from "@/lib/tatConfig";

// Undo Reject Deal. POST { ids: ["C-0001", ...] } (up to 200): Undo Reject Deal. Each case goes back to the page it was rejected from.
// Admin, management and the page's default assignee only (the same people who can reject). Answer: { restored: [{ id, label }], failed: [{ id, error }] }.
export async function POST(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  if (!(await issueScope(me)).canAssign) return NextResponse.json({ error: "Only admin, management or the page's default assignee can restore a deal" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map((id) => String(id ?? "").trim().slice(0, 40)).filter(Boolean))].slice(0, 200);
  if (ids.length === 0) return NextResponse.json({ error: "Select the deals to restore" }, { status: 400 });
  const tat = await readTatConfig();
  const restored = [];
  const failed = [];
  for (const id of ids) {
    try {
      const out = await restoreDeal(id, me, tat);
      if (out.error) failed.push({ id, error: out.error });
      else restored.push({ id, label: out.label });
    } catch (error) {
      console.error("Restore deal failed:", id, error);
      failed.push({ id, error: "Could not save this case" });
    }
  }
  return NextResponse.json({ restored, failed });
}
