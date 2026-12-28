import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db, useDb } from "@/lib/pg";

// Runo CRM webhook. Public in proxy.js (Runo has no login), so it is protected by a shared secret:
//   RUNO_WEBHOOK_SECRET, sent by Runo as the header x-runo-secret / x-webhook-secret, "Authorization: Bearer <secret>", or ?secret= in the URL.
// Step 1 only STORES what arrives (table runo_webhook_events) so the real payload can be seen; it changes no lead or case.
// Always answers 200 so Runo does not keep retrying; `verified` tells whether the secret matched.
// Step 2 (2026-12-12): a VERIFIED event is also written to table call_logs (one row per Runo callId):
//   call event      { callId, callerId, calledBy, name, customerId, phoneNumber, startTime, duration, type, tag, createdAt, userPhone, processId }
//   recording event { callId, recordingUrl }   (arrives separately; it fills recording_url of the same callId, in any order)
// startTime / createdAt are epoch seconds. A failure here never changes the answer (the raw event above is already kept).

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function verified(request) {
  const secret = process.env.RUNO_WEBHOOK_SECRET || "";
  if (!secret) return false;
  const h = request.headers;
  const given = [h.get("x-runo-secret"), h.get("x-webhook-secret"), (h.get("authorization") || "").replace(/^Bearer\s+/i, ""), new URL(request.url).searchParams.get("secret")];
  return given.some((g) => g && same(g, secret));
}

const text = (v) => (v == null ? "" : String(v)).slice(0, 500);
const when = (sec) => { const n = Number(sec); return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null; };
const TYPES = ["incoming", "outgoing", "missed"];

async function saveCall(sql, p) {
  const callId = text(p.callId).trim();
  if (!callId) return;
  const recordingUrl = String(p.recordingUrl ?? "").trim().slice(0, 2000);
  if (recordingUrl && !p.phoneNumber) {
    // recording event: only the link, the call row may not exist yet
    await sql`insert into call_logs (call_id, recording_url, recording_at) values (${callId}, ${recordingUrl}, now())
      on conflict (call_id) do update set recording_url = excluded.recording_url, recording_at = now(), updated_at = now()`;
    return;
  }
  const phone = text(p.phoneNumber);
  const digits = phone.replace(/\D/g, "").slice(-10);
  const type = TYPES.includes(p.type) ? p.type : "";
  const duration = Math.max(0, Math.round(Number(p.duration) || 0));
  let leadId = null, caseId = null;
  if (digits.length === 10) {
    try {
      const c = await sql`select id from cases where right(regexp_replace(mobile, '\\D', '', 'g'), 10) = ${digits} order by id desc limit 1`;
      caseId = c[0]?.id ?? null;
      const l = await sql`select id from leads where right(regexp_replace(mobile, '\\D', '', 'g'), 10) = ${digits} order by id desc limit 1`;
      leadId = l[0]?.id ?? null;
    } catch (error) { console.error("runo call match failed", error.message); }
  }
  await sql`insert into call_logs (call_id, caller_id, called_by, user_phone, customer_name, customer_id, phone_number, phone_digits, call_type, tag,
      start_time, duration_seconds, runo_created_at, process_id, lead_id, case_id, recording_url, recording_at)
    values (${callId}, ${text(p.callerId)}, ${text(p.calledBy)}, ${text(p.userPhone)}, ${text(p.name)}, ${text(p.customerId)}, ${phone}, ${digits}, ${type},
      ${p.tag ? text(p.tag) : null}, ${when(p.startTime)}, ${duration}, ${when(p.createdAt)}, ${text(p.processId)}, ${leadId}, ${caseId},
      ${recordingUrl}, ${recordingUrl ? new Date().toISOString() : null})
    on conflict (call_id) do update set caller_id = excluded.caller_id, called_by = excluded.called_by, user_phone = excluded.user_phone,
      customer_name = excluded.customer_name, customer_id = excluded.customer_id, phone_number = excluded.phone_number, phone_digits = excluded.phone_digits,
      call_type = excluded.call_type, tag = excluded.tag, start_time = excluded.start_time, duration_seconds = excluded.duration_seconds,
      runo_created_at = excluded.runo_created_at, process_id = excluded.process_id, lead_id = excluded.lead_id, case_id = excluded.case_id, updated_at = now()`;
}

export async function POST(request) {
  const raw = (await request.text()).slice(0, 200000);
  let payload = {};
  try { payload = JSON.parse(raw); } catch { payload = {}; }
  const headers = {};
  request.headers.forEach((v, k) => { if (!["cookie", "authorization", "x-runo-secret", "x-webhook-secret"].includes(k)) headers[k] = v.slice(0, 300); });
  const ok = verified(request);
  const eventId = String(payload?.id ?? payload?.event_id ?? payload?.eventId ?? "").slice(0, 200);
  if (useDb) {
    try {
      const sql = db();
      await sql`insert into runo_webhook_events (verified, event_id, headers, payload, raw_body)
        values (${ok}, ${eventId}, ${sql.json(headers)}, ${sql.json(payload)}, ${Object.keys(payload).length ? "" : raw})`;
    } catch (error) { console.error("runo webhook save failed", error.message); }
    if (ok && payload && typeof payload === "object" && payload.callId) {
      try { await saveCall(db(), payload); } catch (error) { console.error("runo call save failed", error.message); }
    }
  }
  return NextResponse.json({ ok: true });
}

// Opening the URL in a browser / a reachability check.
export async function GET() { return NextResponse.json({ ok: true, service: "urjacon runo webhook" }); }
