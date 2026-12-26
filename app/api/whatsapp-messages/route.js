import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults, canSeeRecord } from "@/lib/defaultAssignees";
import { canSee } from "@/lib/assign";
import { sqlReadCases } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";
import { getLead } from "@/lib/leads";
import { caseMessages } from "@/lib/whatsapp/history";

// GET ?case=C-... or ?lead=L-...  -> { messages, note }. A lead has messages only once it is a case. Read-only.
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ messages: [], note: "The WhatsApp log needs the database." });
  const params = new URL(request.url).searchParams;
  let caseId = (params.get("case") || "").slice(0, 40);
  const leadId = (params.get("lead") || "").slice(0, 40);
  if (!caseId && leadId) {
    const lead = await getLead(leadId);
    if (!lead || !(await canSeeRecord(user, lead))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    if (!lead.convertedCaseId) {
      return NextResponse.json({ messages: [], note: "This customer is still a lead. The system sends WhatsApp messages only after the lead becomes a case." });
    }
    caseId = lead.convertedCaseId;
  }
  const [found] = caseId ? await sqlReadCases([caseId]) : [];
  if (!found) return NextResponse.json({ error: "Case not found" }, { status: 404 });
  const row = normalizeCase(found);
  const users = (await readUsers()).filter((u) => u.active);
  if (!canSee(user, row, await readAssigneeDefaults(users))) return NextResponse.json({ error: "This case is not assigned to you" }, { status: 403 });
  return NextResponse.json({ messages: await caseMessages(row), note: "" });
}
