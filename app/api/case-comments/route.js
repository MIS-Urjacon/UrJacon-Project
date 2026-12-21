import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { addComment, deleteComment, editComment, visibleCase } from "@/lib/caseComments";

// Case comments. POST { caseId, body, files } adds, PUT { id, body, files } edits (author / admin), DELETE ?id= removes (author / admin).
// Anyone who can see the case may comment. The comments are read through GET /api/case-timeline (they are part of the journey).
async function start() {
  const user = await getSession();
  if (!user) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!useDb) return { res: NextResponse.json({ error: "Comments need the database" }, { status: 503 }) };
  return { user };
}
const reply = (r) => (r.error ? NextResponse.json({ error: r.error }, { status: r.status }) : NextResponse.json({ ok: true }));

export async function POST(request) {
  const { res, user } = await start();
  if (res) return res;
  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId ?? "").slice(0, 40);
  const users = (await readUsers()).filter((u) => u.active);
  const seen = await visibleCase(user, await readAssigneeDefaults(users), caseId);
  if (seen.error) return reply(seen);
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
