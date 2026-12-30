import { NextResponse } from "next/server";
import { canAccessPage } from "@/lib/access";
import { requireLeadWriter } from "@/lib/session";
import { addChatLead } from "@/lib/chatappLeads";

// POST { leads: [{ chatId, name, remark }] } (up to 50) -> { results: [{ chatId, id } | { chatId, error }] }
// Needs the ChatApp page and the right to change leads.
export async function POST(request) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  if (!canAccessPage(guard.user, "chatapp")) return NextResponse.json({ error: "No access to ChatApp" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const leads = Array.isArray(body?.leads) ? body.leads : [];
  if (!leads.length || leads.length > 50) return NextResponse.json({ error: "Choose 1 to 50 chats" }, { status: 400 });

  // One by one: two chats of the same number must not both become a lead.
  const results = [];
  for (const lead of leads) {
    try {
      results.push({ chatId: lead?.chatId, ...(await addChatLead(lead ?? {}, guard.user)) });
    } catch (error) {
      console.error("chatapp lead failed:", error);
      results.push({ chatId: lead?.chatId, error: "Could not save the lead" });
    }
  }
  return NextResponse.json({ results });
}
