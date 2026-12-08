import { NextResponse } from "next/server";
import { cleanLeadInput, createLead, findOpenLeadByMobile, removeLead, validateLead } from "@/lib/leads";
import { getSession } from "@/lib/session";
import { canAccessPage, canWriteLeads } from "@/lib/access";
import { handoverError } from "@/lib/handover";
import { convertLead } from "@/lib/convertLead";

// Document Receive > Direct Document: a customer who comes with the documents directly. The lead (everything the Add
// lead form asks) and the handover details (what Lead Tracker's "Document given" asks) are filled in one popup; this
// saves the lead as already confirmed and creates its case at Document Receive.
export async function POST(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canAccessPage(user, "document-receive") && !canWriteLeads(user)) {
    return NextResponse.json({ error: "No access to Document Receive" }, { status: 403 });
  }
  const input = cleanLeadInput(await request.json().catch(() => ({})));
  const error = validateLead(input) || (input.village ? "" : "Village is required") || handoverError(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const duplicate = await findOpenLeadByMobile(input.mobile);
  if (duplicate) {
    return NextResponse.json({ error: `An open lead with this mobile number already exists (${duplicate.id}). Continue it from Lead Tracker with Document given.` }, { status: 409 });
  }
  const now = new Date().toISOString();
  const by = user.name ?? "Unknown";
  const record = {
    timestamp: now, updatedAt: now, status: "open", lostReason: "", convertedCaseId: null,
    createdBy: by, updatedBy: by,
    followUps: [{ at: now, type: "Direct", outcome: "Document given", nextFollowUp: "", remark: "Direct document at Document Receive", by }],
    ...input,
    leadStage: "documentsReady",
    outcome: "Document given",
    agent: by, // never trust a client-entered staff name
  };
  try {
    await createLead(record);
  } catch (e) {
    console.error("direct document: createLead failed:", e);
    return NextResponse.json({ error: "Could not save the lead. Please try again." }, { status: 500 });
  }
  const result = await convertLead(record.id, user, { skipVisibility: true });
  if (result.error) {
    await removeLead(record.id).catch(() => {}); // no half-made lead is left behind
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ lead: result.lead, case: result.case }, { status: 201 });
}
