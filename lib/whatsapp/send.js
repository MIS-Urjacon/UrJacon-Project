import { db, useDb } from "@/lib/pg";
import { TEMPLATES } from "@/lib/whatsapp/templates";

// Sends WhatsApp template messages through Meta's Cloud API and logs each one in `whatsapp_messages`.
//   WHATSAPP_ENABLED=true   -> really send. Anything else -> dry run: the message is only logged (status dry_run).
// A failure here never stops the step that triggered it: notify() always resolves.

const GRAPH = "https://graph.facebook.com/v21.0";

// 10-digit Indian mobile -> 91XXXXXXXXXX; anything else is refused.
export function waNumber(raw) {
  const d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 10 && /^[6-9]/.test(d)) return `91${d}`;
  if (d.length === 12 && d.startsWith("91") && /^[6-9]/.test(d[2])) return d;
  return "";
}

async function post(template, to, params) {
  const res = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to, type: "template",
      template: {
        name: template, language: { code: "en_US" },
        components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text: String(text) })) }],
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `WhatsApp error ${res.status}`);
  return json?.messages?.[0]?.id ?? "";
}

// WhatsApp refuses new lines, tabs and 5+ spaces inside a variable, and a variable over 1024 characters.
const clean = (v) => String(v ?? "").replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 1000) || "-";

// notify("doc_received", caseRow, { ctx, key, mobile }): the message of this event. ctx = values of the event (amounts, bank ...),
// key = what makes this send unique for the case (default "once": the same event is sent once per case), mobile = override
// (the surveyor's number). Returns the log status.
export async function notify(event, row, { mobile, ctx = {}, key } = {}) {
  try {
    const def = TEMPLATES[event];
    if (!def || !useDb || !row?.id) return "ignored";
    const live = process.env.WHATSAPP_ENABLED === "true"
      && process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID;
    const to = waNumber(mobile ?? (def.to === "surveyor" ? "" : row.mobile));
    const params = def.params(row, ctx).map(clean);
    key = String(key ?? "once");
    const sql = db();
    // Cases made before the go-live date (the migrated ones) never get a message.
    const goLive = process.env.WHATSAPP_GO_LIVE_FROM ? new Date(process.env.WHATSAPP_GO_LIVE_FROM) : null;
    const oldCase = goLive && row.timestamp && new Date(row.timestamp) < goLive;
    const status = oldCase || !to ? "skipped" : live ? "pending" : "dry_run";
    const reason = oldCase ? "Case was made before WhatsApp go-live"
      : !to ? (def.to === "surveyor" ? "The surveyor has no valid mobile number" : "No valid mobile number on the case")
      : live ? "" : "WHATSAPP_ENABLED is not true";
    // One message per case + event + key: a second try finds the row and does nothing.
    const [log] = await sql`
      INSERT INTO whatsapp_messages (case_id, event, template, dedupe_key, recipient_type, to_mobile, params, status, reason)
      VALUES (${row.id}, ${event}, ${def.template}, ${key}, ${def.to}, ${to}, ${sql.json(params)}, ${status === "pending" ? "failed" : status}, ${status === "pending" ? "sending" : reason})
      ON CONFLICT (case_id, event, dedupe_key, recipient_type) DO NOTHING
      RETURNING id`;
    if (!log) return "duplicate";
    if (status !== "pending") return status;
    try {
      const id = await post(def.template, to, params);
      await sql`UPDATE whatsapp_messages SET status = 'sent', reason = '', wa_message_id = ${id}, sent_at = now() WHERE id = ${log.id}`;
      return "sent";
    } catch (error) {
      await sql`UPDATE whatsapp_messages SET status = 'failed', reason = ${String(error.message).slice(0, 500)} WHERE id = ${log.id}`;
      return "failed";
    }
  } catch (error) {
    console.error("[whatsapp]", event, error.message);
    return "error";
  }
}
