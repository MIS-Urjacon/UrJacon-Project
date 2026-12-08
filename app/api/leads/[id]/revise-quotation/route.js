import { NextResponse } from "next/server";
import { getLead, saveLead } from "@/lib/leads";
import { getSession, requireLeadWriter } from "@/lib/session";
import { canSee, assigneeIds, NO_ASSIGNMENT } from "@/lib/assign";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { quotationSeries, quotationVersion, withQuotationSnapshot } from "@/lib/quotation";

export async function POST(request, { params }) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead || !(await canSeeRecord(guard.user, lead))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (lead.status !== "open" && lead.status !== "quotation") {
    return NextResponse.json({ error: "Only an open lead with a sent quotation can be revised" }, { status: 409 });
  }
  if (lead.quotationStatus !== "sent") {
    return NextResponse.json({ error: "Send the current quotation before creating a revision" }, { status: 409 });
  }

  const { reason = "", kind = "" } = await request.json().catch(() => ({}));
  const revisionReason = reason.toString().trim();
  // kind "new": a separate quotation for the same customer (for example another kW), not a correction. It needs no reason.
  const isNew = kind === "new";
  if (!isNew && !revisionReason) {
    return NextResponse.json({ error: "Enter the reason for revising this quotation" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const user = await getSession();
  const by = user?.name ?? "Unknown";
  const archived = withQuotationSnapshot(lead, { status: "sent" });
  const updated = {
    ...lead,
    quotationRevision: quotationVersion(lead) + 1,
    quotationRevisionReason: isNew ? "" : revisionReason,
    ...(isNew ? { quotationSeries: quotationSeries(lead) + 1, quotationSeriesStart: quotationVersion(lead) + 1 } : {}),
    quotationRevisions: archived,
    quotationStatus: "draft",
    quotationCreatedAt: now,
    quotationSentAt: "",
    quotationSentBy: "",
    quotationChannel: "",
    updatedAt: now,
    updatedBy: by,
  };
  await saveLead(updated);
  return NextResponse.json(updated);
}
