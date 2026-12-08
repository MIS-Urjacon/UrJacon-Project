import { NextResponse } from "next/server";
import { requireLeadWriter } from "@/lib/session";
import { convertLead } from "@/lib/convertLead";

export async function POST(_request, { params }) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const { id } = await params;
  const result = await convertLead(id, guard.user);
  if (result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ lead: result.lead, case: result.case }, { status: 201 });
}

// payment mode is chosen at Document Receive
