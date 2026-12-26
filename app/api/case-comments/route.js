import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { addComment, commentNotifications, deleteComment, editComment, listComments, markCommentsSeen, visibleCase } from "@/lib/caseComments";

// Case comments. POST { caseId, body, files } adds, PUT { id, body, files } edits (author / admin), DELETE ?id= removes (author / admin).
// Anyone who can see the case may comment. GET ?caseId= lists a case's comments, GET ?mine=1 is the bell, POST { action: "seen", caseId }
// marks a case's comments as read. They are also part of the journey (GET /api/case-timeline).
async function start() {
  const user = await getSession();
  if (!user) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!useDb) return { res: NextResponse.json({ error: "Comments need the database" }, { status: 503 }) };
  return { user };
}
const reply = (r) => (r.error ? NextResponse.json({ error: r.error }, { status: r.status }) : NextResponse.json({ ok: true }));

async function seeCase(user, caseId) {
  const users = (await readUsers()).filter((u) => u.active);
  return visibleCase(user, await readAssigneeDefaults(users), caseId);
}

export async function GET(request) {
  const { res, user } = await start();
  if (res) return res;
  const params = new URL(request.url).searchParams;
  if (params.get("mine") === "1") {
    const users = (await readUsers()).filter((u) => u.active);
    return NextResponse.json(await commentNotifications(user, await readAssigneeDefaults(users)));
  }
  const caseId = String(params.get("caseId") ?? "").slice(0, 40);
  const seen = await seeCase(user, caseId);
  if (seen.error) return reply(seen);
  const rows = await listComments(caseId);
  return NextResponse.json(rows.map((c) => ({
    commentId: c.id, detail: c.body, files: c.files ?? [], by: c.created_by, at: c.created_at, edited: Boolean(c.edited_at),
    canEdit: user.role === "admin" || c.created_by_id === user.id,
  })));
}

export async function POST(request) {
  const { res, user } = await start();
  if (res) return res;
  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId ?? "").slice(0, 40);
  const seen = await seeCase(user, caseId);
  if (seen.error) return reply(seen);
  if (body.action === "seen") { await markCommentsSeen(user, caseId); return NextResponse.json({ ok: true }); }
  return reply(await addComment(user, caseId, body.body, body.files));
}

export async function PUT(request) {
  const { res, user } = await start();
  if (res) return res;
  const body = await request.json().catch(() => ({}));
  return reply(await editComment(user, Number(body.id), body.body, body.files));
}

export async function DELETE(request) {
  const { res, user } = await start();
  if (res) return res;
  return reply(await deleteComment(user, Number(new URL(request.url).searchParams.get("id"))));
}
