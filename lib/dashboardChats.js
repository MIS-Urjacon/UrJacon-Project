import { db } from "@/lib/pg";
import { chatsSince } from "@/lib/chatapp";
import { indiaDay } from "@/lib/dashboardPeriod";

// Dashboard > ChatApp: the chats of the ChatApp number in the period. Read from ChatApp (kept 3 minutes), with two small
// database reads (leads added from WhatsApp; system messages sent). Nothing is stored.
const last10 = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);

export async function queryChatTab(range) {
  const sql = db();
  const [{ chats, partial }, [{ n: leadsAdded }], sent] = await Promise.all([
    chatsSince(Date.parse(range.chartFrom)),
    sql`select count(*)::int n from leads where source = 'WhatsApp' and timestamp >= ${range.from}`,
    sql`select case_id, right(regexp_replace(to_mobile, '\\D', '', 'g'), 10) phone, min(coalesce(sent_at, created_at)) first_sent
      from whatsapp_messages where status = 'sent' and recipient_type = 'customer' and coalesce(sent_at, created_at) >= ${range.from}
      group by 1, 2`,
  ]);
  const from = Date.parse(range.from);
  const active = chats.filter((c) => Date.parse(c.lastAt) >= from);
  const wrote = active.filter((c) => c.lastInAt && Date.parse(c.lastInAt) >= from);
  // The last message of the chat is the customer's: we have not answered.
  const waiting = wrote.filter((c) => Date.parse(c.lastAt) - Date.parse(c.lastInAt) < 2000);
  const row = (c) => ({ id: c.id, phone: c.phone, name: c.name || c.record?.name || "", record: c.record?.id ?? "", at: c.lastInAt, unread: c.unread });
  const byPhone = new Map(chats.map((c) => [last10(c.phone), c]));
  const replied = sent
    .map((m) => ({ m, c: byPhone.get(m.phone) }))
    .filter(({ m, c }) => c?.lastInAt && Date.parse(c.lastInAt) > m.first_sent.getTime())
    .map(({ m, c }) => ({ ...row(c), record: m.case_id }))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const perDay = new Map(range.days.map((day) => [day, 0]));
  for (const c of chats) {
    const day = c.lastInAt && indiaDay(c.lastInAt);
    if (perDay.has(day)) perDay.set(day, perDay.get(day) + 1);
  }
  const kinds = { "New number": 0, "Open lead": 0, "Case": 0, "Closed lead": 0 };
  const KIND = { lead: "Open lead", case: "Case", oldLead: "Closed lead" };
  for (const c of wrote) kinds[KIND[c.record?.kind] ?? "New number"] += 1;
  return {
    partial,
    total: {
      chats: active.length, wrote: wrote.length, waiting: waiting.length, unread: active.reduce((n, c) => n + c.unread, 0),
      newNumbers: kinds["New number"], leadsAdded, messaged: sent.length, replied: replied.length,
    },
    kinds: Object.entries(kinds).map(([label, count]) => ({ label, count })),
    days: [...perDay].map(([day, count]) => ({ day, count })),
    waiting: waiting.slice(0, 100).map(row),
    replied: replied.slice(0, 100),
  };
}
