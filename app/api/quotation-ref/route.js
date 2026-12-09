import { NextResponse } from "next/server";
import { requireLeadWriter } from "@/lib/session";
import { nextQuotationRef } from "@/lib/quotationRef";

// The next automatic quotation reference number (URJ/Q/26-27/0107). Asked by the quotation form when it opens a new quotation.
export async function GET() {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  return NextResponse.json({ ref: await nextQuotationRef() }, { headers: { "Cache-Control": "no-store" } });
}
