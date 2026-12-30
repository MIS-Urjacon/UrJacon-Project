import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { readUsers } from "@/lib/users";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { visibleCase } from "@/lib/caseComments";
import { ChatAppError, chatAppReady, copyCustomerFile, customerFiles } from "@/lib/chatapp";

// Files a customer sent on WhatsApp (ChatApp), for the Document Receive popup.
//   GET ?case=<id>           -> { files }              photos and PDFs from the chat of the case's mobile
//   POST { caseId, id }      -> { url, name, type }    copies one of them into our storage (the case is saved by Submit, not here)
async function start(caseId) {
  const user = await getSession();
  if (!user) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canAccessPage(user, "document-receive")) return { res: NextResponse.json({ error: "No access to Document Receive" }, { status: 403 }) };
  if (!useDb || !chatAppReady()) return { off: true };
  const users = (await readUsers()).filter((u) => u.active);
  const seen = await visibleCase(user, await readAssigneeDefaults(users), String(caseId ?? "").slice(0, 40));
  if (seen.error) return { res: NextResponse.json({ error: seen.error }, { status: seen.status }) };
  return { row: seen.row };
}

const failed = (error) => {
  console.error("chatapp files failed:", error.message);
  return NextResponse.json({ error: error instanceof ChatAppError ? error.message : "Could not reach ChatApp. Please try again." }, { status: 502 });
};

export async function GET(request) {
  try {
    const { res, off, row } = await start(new URL(request.url).searchParams.get("case"));
    if (res) return res;
    if (off) return NextResponse.json({ files: [] });
    return NextResponse.json({ files: await customerFiles(row.mobile) });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request) {
  const body = (await request.json().catch(() => null)) ?? {};
  try {
    const { res, off, row } = await start(body.caseId);
    if (res) return res;
    if (off) return NextResponse.json({ error: "ChatApp is not set up" }, { status: 503 });
    return NextResponse.json(await copyCustomerFile(row.mobile, String(body.id ?? "")));
  } catch (error) {
    return failed(error);
  }
}
