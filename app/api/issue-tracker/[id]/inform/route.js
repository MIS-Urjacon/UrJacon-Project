import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { getIssue } from "@/lib/issueTracker";
import { issueScope, issueVisible } from "@/lib/issueAccess";
import { getCase } from "@/lib/store";
import { notify } from "@/lib/whatsapp/send";
import { informInfo, recordInform, waNumber } from "@/lib/lostDeals";

async function load(params, me) {
  const id = Number((await params).id);
  const issue = Number.isInteger(id) ? await getIssue(id) : null;
  const scope = await issueScope(me);
  return issue && issueVisible(scope, issue) ? issue : null;
}

// Inform Customer is MANUAL only: nothing is ever sent by itself.
//   GET  -> { mobile, whatsapp, message }: the customer's number and a message to start from (the person edits it).
//   POST { message } -> records that the person informed the customer and answers with the WhatsApp link (wa.me) to open.
export async function GET(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const issue = await load(params, me);
  if (!issue) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  return NextResponse.json({ ...(await informInfo(issue)), informs: issue.informs });
}

export async function POST(request, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({ error: "Issues & Problems needs the database" }, { status: 503 });
  const issue = await load(params, me);
  if (!issue) return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const message = String(body.message ?? "").trim().slice(0, 1000);
  if (!message) return NextResponse.json({ error: "Write the message for the customer" }, { status: 400 });
  const info = await informInfo(issue);
  if (!info.whatsapp) return NextResponse.json({ error: "This customer has no valid mobile number in the system" }, { status: 400 });
  if (info.auto) {
    // Case issue: the approved template issue_inform goes to the customer (logged in whatsapp_messages, once per press).
    const row = await getCase(issue.caseId);
    if (!row) return NextResponse.json({ error: "The case of this issue was not found" }, { status: 404 });
    const status = await notify("issue_inform", row, { mobile: info.whatsapp, ctx: { detail: message.split("\n")[0].slice(0, 300) }, key: `${issue.id}-${Date.now()}` });
    if (status !== "sent" && status !== "dry_run") return NextResponse.json({ error: `The message could not be sent (${status}). See whatsapp_messages.` }, { status: 502 });
    const informs = await recordInform(issue.id, { message, mobile: info.whatsapp }, me);
    return NextResponse.json({ informs, sent: true, dryRun: status === "dry_run" });
  }
  const informs = await recordInform(issue.id, { message, mobile: info.whatsapp }, me);
  return NextResponse.json({ informs, url: `https://wa.me/${waNumber(info.mobile)}?text=${encodeURIComponent(message)}` });
}
