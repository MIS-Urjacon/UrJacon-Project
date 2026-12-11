import { NextResponse } from "next/server";
import { getLead } from "@/lib/leads";
import { requireLeadWriter } from "@/lib/session";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { listSentQuotations } from "@/lib/quotationSent";

// GET /api/quotation-sent?lead=L-0001: the frozen copies of the quotations sent to that lead (for the Quotation pages).
export async function GET(request) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const leadId = new URL(request.url).searchParams.get("lead") ?? "";
  const lead = leadId ? await getLead(leadId) : null;
  if (!lead || !(await canSeeRecord(guard.user, lead))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  return NextResponse.json(await listSentQuotations(leadId), { headers: { "Cache-Control": "no-store" } });
}
