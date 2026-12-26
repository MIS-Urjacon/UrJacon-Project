import { db } from "@/lib/pg";

// WhatsApp tab of the customer popup: what the system sent (or tried to send) for a case, newest first. Read-only.
// "sent" means WhatsApp accepted the message; delivered / read is not tracked.
const label = (event) => { const s = String(event).replaceAll("_", " "); return s.charAt(0).toUpperCase() + s.slice(1); };
const TO = { customer: "Customer", surveyor: "Surveyor", staff: "Staff" };

export async function caseMessages(row) {
  const logged = await db()`select event, status, reason, recipient_type, to_mobile, params, created_at, sent_at
    from whatsapp_messages where case_id = ${row.id} order by created_at desc, id desc`;
  const messages = logged.map((m) => {
    const params = Array.isArray(m.params) ? m.params : [];
    return {
      title: label(m.event), status: m.status, reason: m.reason, to: TO[m.recipient_type] ?? m.recipient_type, mobile: m.to_mobile,
      at: (m.sent_at ?? m.created_at).toISOString(),
      // The inverter password is not repeated here.
      values: (m.event === "inverter_details" ? params.slice(0, 3) : params).filter((v) => v && v !== "-"),
    };
  });
  // "Send payment details to customer" (Ask 90% Payment) opens WhatsApp and the person presses send there.
  const byHand = (row.paymentDetailsSent ?? []).map((p) => ({
    title: "Payment details", status: "manual", reason: "", to: "Customer", mobile: p.mobile ?? "", at: p.at ?? p.sentAt ?? "",
    values: [], by: p.by ?? p.sentBy ?? "",
  }));
  return [...messages, ...byHand].sort((a, b) => (a.at < b.at ? 1 : -1));
}
