import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults, canSeeRecord } from "@/lib/defaultAssignees";
import { canSee } from "@/lib/assign";
import { sqlReadCases } from "@/lib/sql";
import { normalizeCase } from "@/lib/store";
import { getLead } from "@/lib/leads";
import { ChatAppError, chatAppReady, listMessages } from "@/lib/chatapp";

// GET ?case=C-... or ?lead=L-... [&next=<cursor>] -> { messages, next }: the ChatApp chat of that customer's mobile, for the
// WhatsApp tab of the customer popup. Anyone who may see the case / lead may read it. Nothing is stored.
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb || !chatAppReady()) return NextResponse.json({ messages: [], next: null, off: true });
  const params = new URL(request.url).searchParams;
  const caseId = (params.get("case") || "").slice(0, 40);
  const leadId = (params.get("lead") || "").slice(0, 40);
  let record;
  if (caseId) {
    const [found] = await sqlReadCases([caseId]);
    record = found && normalizeCase(found);
    const users = (await readUsers()).filter((u) => u.active);
    if (!record || !canSee(user, record, await readAssigneeDefaults(users))) return NextResponse.json({ error: "Case not found" }, { status: 404 });
  } else {
    record = leadId ? await getLead(leadId) : null;
    if (!record || !(await canSeeRecord(user, record))) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  const phone = String(record.mobile ?? "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) return NextResponse.json({ messages: [], next: null });
  const next = params.get("next") || "";
  try {
    return NextResponse.json(await listMessages(`91${phone}@c.us`, /^[\w,.-]{1,120}$/.test(next) ? next : ""));
  } catch (error) {
    console.error("chatapp customer chat failed:", error.message);
    return NextResponse.json({ error: error instanceof ChatAppError ? error.message : "Could not reach ChatApp. Please try again." }, { status: 502 });
  }
}
