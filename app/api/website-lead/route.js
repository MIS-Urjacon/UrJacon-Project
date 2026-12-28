import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { cleanLeadInput, createLead, findOpenLeadByMobile, validateLead } from "@/lib/leads";
import { sqlOpenLeadMobiles } from "@/lib/sql";
import { useDb } from "@/lib/pg";
import { WEBSITE_SOURCE, websiteLeadInput } from "@/lib/websiteLead";

// Leads of the www.urjacon.com forms. Public in proxy.js (the website has no login), so every call must carry the shared secret
// WEBSITE_LEAD_SECRET in the header x-website-secret; without it (or when it is not set here) nothing is read or saved.
// The lead is made like Add lead makes it (open, stage new, no assignment, no WhatsApp). A mobile number that already has an
// open lead makes no second one.

function allowed(request) {
  const secret = process.env.WEBSITE_LEAD_SECRET || "";
  const given = request.headers.get("x-website-secret") || "";
  const a = Buffer.from(given), b = Buffer.from(secret);
  return secret !== "" && a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request) {
  if (!allowed(request)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Send the form as JSON" }, { status: 400 });
  const { input: fields, error: fieldError } = websiteLeadInput(body);
  const input = fields && cleanLeadInput(fields);
  const error = fieldError || validateLead(input);
  if (error) return NextResponse.json({ error }, { status: 422 });

  try {
    const exists = useDb ? (await sqlOpenLeadMobiles([input.mobile])).size > 0 : Boolean(await findOpenLeadByMobile(input.mobile));
    if (exists) return NextResponse.json({ ok: true, duplicate: true });

    const now = new Date().toISOString();
    const record = {
      timestamp: now,
      updatedAt: now,
      status: "open",
      lostReason: "",
      convertedCaseId: null,
      createdBy: WEBSITE_SOURCE,
      updatedBy: WEBSITE_SOURCE,
      followUps: [],
      ...input,
      agent: WEBSITE_SOURCE,
    };
    await createLead(record);
    return NextResponse.json({ ok: true, id: record.id }, { status: 201 });
  } catch (e) {
    console.error("website lead failed:", e);
    return NextResponse.json({ error: "Could not save the lead" }, { status: 500 });
  }
}
