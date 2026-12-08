import { NextResponse } from "next/server";
import { cleanLeadInput, getLead, validateLead, saveLead, removeLead } from "@/lib/leads";
import { getSession, requireAdmin } from "@/lib/session";
import { requireLeadWriter } from "@/lib/session";
import { canSee, assigneeIds, NO_ASSIGNMENT } from "@/lib/assign";
import { canSeeRecord } from "@/lib/defaultAssignees";
import { readOffices } from "@/lib/offices";
import { readUsers } from "@/lib/users";
import { logAssignments } from "@/lib/assignments";

// Document Receive only needs these fields from its linked lead.
const DOCUMENT_CONTEXT_FIELDS = [
  "kwWanted", "productCode", "brand", "quotationPanelBrand", "productInterested", "connectionType",
  "pricing", "paymentMode", "preferredPaymentMode", "leadSource", "source",
  "dealer", "liaisoning", "branch", "route", "mobile", "email", "state", "remark",
];

export async function GET(_request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead || !(await canSeeRecord(me, lead))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  return NextResponse.json(Object.fromEntries(DOCUMENT_CONTEXT_FIELDS.map((key) => [key, lead[key]])), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PUT(request, { params }) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const { id } = await params;
  const body = await request.json();
  const input = cleanLeadInput(body);
  const current = await getLead(id);
  if (!current || !(await canSeeRecord(guard.user, current))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  // A direct quotation (no BP SC Number) may have no mobile number.
  const direct = current.status === "quotation";
  const error = validateLead(direct ? { ...input, mobile: input.mobile || "0000000000" } : input)
    || (direct || input.village ? "" : "Village is required");
  if (error) return NextResponse.json({ error }, { status: 400 });
  if (current.status === "converted") {
    return NextResponse.json({ error: "Converted leads cannot be edited" }, { status: 409 });
  }

  const action = body.action ?? "save";
  if (!["save", "lost", "reopen"].includes(action)) {
    return NextResponse.json({ error: "Invalid lead action" }, { status: 400 });
  }
  const lostReason = (body.lostReason ?? "").toString().trim();
  if (action === "lost" && !lostReason) {
    return NextResponse.json({ error: "Lost reason is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const user = await getSession();
  const followUp = body.followUp ?? {};
  const hasFollowUp = [followUp.type, followUp.outcome, followUp.remark].some((value) =>
    value?.toString().trim()
  );
  const followUps = [...(current.followUps ?? [])];
  // Visit required: the office (code + address) the visit is for, from Settings > System Masters > Office.
  let office = null;
  if (hasFollowUp && followUp.outcome === "Visit required") {
    const offices = await readOffices();
    const code = (followUp.officeCode ?? "").toString().trim();
    office = offices.find((item) => item.code === code) ?? null;
    if (offices.length && !office) return NextResponse.json({ error: "Select the office for the visit" }, { status: 400 });
  }
  if (hasFollowUp) {
    followUps.push({
      at: now,
      type: (followUp.type ?? "Call").toString().trim(),
      outcome: (followUp.outcome ?? "").toString().trim(),
      nextFollowUp: input.nextFollowUp,
      remark: (followUp.remark ?? "").toString().trim(),
      ...(followUp.visitBy ? { visitBy: followUp.visitBy.toString().trim().slice(0, 120) } : {}),
      ...(office ? { officeCode: office.code, officeAddress: office.address } : {}),
      by: user?.name ?? "Unknown",
    });
  }

  const updated = {
    ...current,
    ...input,
    // The staff owner is assigned at creation from the authenticated session.
    agent: current.agent || user?.name || "Unknown",
    status: direct ? "quotation" : action === "lost" ? "lost" : "open",
    lostReason: action === "lost" ? lostReason : "",
    updatedAt: now,
    updatedBy: user?.name ?? "Unknown",
    followUps,
  };
  if (input.leadStage !== current.leadStage && assigneeIds(current).length) Object.assign(updated, NO_ASSIGNMENT);
  // Visit required + Visit By: the person going for the visit becomes the temporary assignee of this lead (so it shows
  // for them). The next interaction that is not a new visit takes that automatic assignment back.
  let visitAssignee = null;
  if (hasFollowUp && followUp.outcome === "Visit required" && followUp.visitBy) {
    const wanted = followUp.visitBy.toString().trim().toLowerCase();
    visitAssignee = (await readUsers()).find((u) => u.active && u.name.trim().toLowerCase() === wanted) ?? null;
    if (visitAssignee) {
      Object.assign(updated, {
        assignedToIds: [visitAssignee.id], assignedTo: visitAssignee.id, assignedToName: visitAssignee.name,
        assignedBy: user?.name ?? "Unknown", assignedAt: now, assignedVia: "visit",
      });
    }
  } else if (hasFollowUp && current.assignedVia === "visit") {
    Object.assign(updated, NO_ASSIGNMENT);
  }
  if (current.issue?.open && hasFollowUp) {
    updated.issue = { ...current.issue, open: false, resolvedAt: now, resolvedBy: user?.name ?? "Unknown" };
  }
  await saveLead(updated);
  if (visitAssignee) {
    await logAssignments([{
      recordType: "lead", recordId: updated.id, customerName: updated.customerName ?? "", bpScNumber: updated.bpScNumber ?? "",
      kind: "temporary", action: "assigned", page: "call-tracker", pageLabel: "Lead Tracker",
      assignedById: user?.id ?? "", assignedByName: user?.name ?? "Unknown",
      assignedOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), assignedAt: now,
      assignedToId: visitAssignee.id, assignedToName: visitAssignee.name,
    }]).catch(() => {});
  }
  return NextResponse.json(updated);
}

// Admin-only cleanup endpoint. There is intentionally no delete button in the
// lead UI because history should normally be retained.
export async function DELETE(_request, { params }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!(await getLead(id))) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  await removeLead(id);
  return NextResponse.json({ ok: true });
}
