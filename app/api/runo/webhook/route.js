import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db, useDb } from "@/lib/pg";

// Runo CRM webhook. Public in proxy.js (Runo has no login), so it is protected by a shared secret:
//   RUNO_WEBHOOK_SECRET, sent by Runo as the header x-runo-secret / x-webhook-secret, "Authorization: Bearer <secret>", or ?secret= in the URL.
// Step 1 only STORES what arrives (table runo_webhook_events) so the real payload can be seen; it changes no lead or case.
// Always answers 200 so Runo does not keep retrying; `verified` tells whether the secret matched.

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

function verified(request) {
  const secret = process.env.RUNO_WEBHOOK_SECRET || "";
  if (!secret) return false;
  const h = request.headers;
  const given = [h.get("x-runo-secret"), h.get("x-webhook-secret"), (h.get("authorization") || "").replace(/^Bearer\s+/i, ""), new URL(request.url).searchParams.get("secret")];
  return given.some((g) => g && same(g, secret));
}

export async function POST(request) {
  const raw = (await request.text()).slice(0, 200000);
  let payload = {};
  try { payload = JSON.parse(raw); } catch { payload = {}; }
  const headers = {};
  request.headers.forEach((v, k) => { if (!["cookie", "authorization", "x-runo-secret", "x-webhook-secret"].includes(k)) headers[k] = v.slice(0, 300); });
  const eventId = String(payload?.id ?? payload?.event_id ?? payload?.eventId ?? "").slice(0, 200);
  if (useDb) {
    try {
      const sql = db();
      await sql`insert into runo_webhook_events (verified, event_id, headers, payload, raw_body)
        values (${verified(request)}, ${eventId}, ${sql.json(headers)}, ${sql.json(payload)}, ${Object.keys(payload).length ? "" : raw})`;
    } catch (error) { console.error("runo webhook save failed", error.message); }
  }
  return NextResponse.json({ ok: true });
}

// Opening the URL in a browser / a reachability check.
export async function GET() { return NextResponse.json({ ok: true, service: "urjacon runo webhook" }); }
