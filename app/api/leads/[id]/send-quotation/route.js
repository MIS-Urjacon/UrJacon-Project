import { NextResponse } from "next/server";
import { getLead, saveLead } from "@/lib/leads";
import { getSession, requireLeadWriter } from "@/lib/session";
import { canSee, assigneeIds, NO_ASSIGNMENT } from "@/lib/assign";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { withQuotationSnapshot } from "@/lib/quotation";
import { recordSentQuotation } from "@/lib/quotationSent";

// Making the PDF with headless Chrome takes a few seconds (more on a cold start).
export const maxDuration = 60;

// This is the single integration point for quotation delivery. Today it records
// a manual send. When WhatsApp is connected, dispatch the message here first and
// only mark the quotation sent after the provider confirms delivery acceptance.
export async function POST(request, { params }) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead || !(await canSeeRecord(guard.user, lead))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (lead.status !== "open" && lead.status !== "quotation") {
    return NextResponse.json({ error: "Only an open lead can be sent a quotation" }, { status: 409 });
  }
  if (!lead.quotationReference) {
    return NextResponse.json({ error: "Create the quotation before sending it" }, { status: 400 });
  }
  if (lead.quotationStatus === "sent") {
    return NextResponse.json({ error: "This quotation has already been sent" }, { status: 409 });
  }
  if (!lead.quotationEntity || !lead.quotationSystemType || !lead.quotationDcrType || !lead.quotationGridType) {
    return NextResponse.json({ error: "Complete the quotation configuration before sending it" }, { status: 400 });
  }
  if (!(Number(lead.kwWanted) > 0) || !(Number(lead.dealAmount) > 0)) {
    return NextResponse.json({ error: "System size and quotation price are required before sending" }, { status: 400 });
  }
  const now = new Date().toISOString();
  const user = await getSession();
  const by = user?.name ?? "Unknown";
  const updated = {
    ...lead,
    // The quotation is standalone: sending it does not move the lead or touch Lead Tracker.
    quotationStatus: "sent",
    quotationSentAt: now,
    quotationSentBy: by,
    quotationChannel: "Manual (WhatsApp integration pending)",
    quotationRevisions: withQuotationSnapshot(lead, { status: "sent", sentAt: now, sentBy: by }),
    updatedAt: now,
    updatedBy: by,
  };
  // Make and keep the PDF first: if it cannot be kept, the quotation is not marked as sent.
  const { snapshotHtml } = await request.json().catch(() => ({}));
  try {
    await recordSentQuotation(updated, snapshotHtml, { sentAt: now, sentBy: by });
  } catch (error) {
    if (error.code === "23505") return NextResponse.json({ error: "This quotation was just sent. Refresh the page." }, { status: 409 });
    console.error("quotation sent copy failed:", error);
    return NextResponse.json({ error: error.message?.startsWith("The ") ? error.message : "Could not keep the PDF of the quotation. Please try again." }, { status: 400 });
  }
  await saveLead(updated);
  return NextResponse.json({
    lead: updated,
    delivery: { channel: updated.quotationChannel, providerMessageId: null, whatsappIntegrated: false },
  });
}
